# Writes chain variants B, C, D into scratch snapshots of HEAD (A is HEAD as is).
import sys
S = sys.argv[1]
F = "/src/core/writers/fitted-pair-chain.ts"
base = open(S + "/varA" + F).read()

def rep(s, a, b):
    assert s.count(a) == 1, a[:80]
    return s.replace(a, b)

SHARED_OLD = '''          const firstLevels = contexts[contextStart[s]];
          let shared = firstLevels.length;
          for (let c = contextStart[s] + 1; c < contextStart[s + 1]; c++) shared = sharedLevels(firstLevels, contexts[c], shared);
          for (let k = 0; k < count; k++) common[k] = smoothUp(firstLevels, 0, shared, optionPair[first + k], unigramShare[optionPair[first + k]]);
          for (let c = contextStart[s]; c < contextStart[s + 1]; c++) {
            const row = (c - contextStart[s]) * widest;
            const levels = contexts[c];
            let sum = 0;
            for (let k = 0; k < count; k++) {
              lower[row + k] = smoothUp(levels, shared, levels.length, optionPair[first + k], common[k]);'''
SHARED_NEW = '''          for (let c = contextStart[s]; c < contextStart[s + 1]; c++) {
            const row = (c - contextStart[s]) * widest;
            const levels = contexts[c];
            let sum = 0;
            for (let k = 0; k < count; k++) {
              lower[row + k] = probability(levels, optionPair[first + k]);'''
B = rep(base, SHARED_OLD, SHARED_NEW)
open(S + "/varB" + F, "w").write(B)

C = rep(B, '''          const levels = levelsOf(before, slotPair[s]);
          let c = contextStart[s];
          while (c < contexts.length && contexts[c] !== levels) c++;''', '''          const levels = contextLevels(before, slotPair[s]);
          let c = contextStart[s];
          while (c < contexts.length && !equalLevels(contexts[c], levels)) c++;''')
C = rep(C, '''  const smoothUp =''', '''  const equalLevels = (a: readonly Followers[], b: readonly Followers[]) => a.length === b.length && a.every((level, k) => level === b[k]);
  const smoothUp =''')
open(S + "/varC" + F, "w").write(C)

# D: no grouping. Each state finds its levels and sums over the options itself.
start = base.index('''      /**
       * Each state's two-pair level, if the table saw it, and its context:''')
end = base.index('''      // The forward pass:''')
D_BODY = '''      /** Each state's levels below two pairs, and its two-pair level if the table saw it. */
      const below: (readonly Followers[])[] = new Array(states);
      const twoPair: (Followers | undefined)[] = new Array(states);
      for (let s = 0; s < slots; s++) {
        for (let a = 0; a < beforeCount[s]; a++) {
          const state = stateStart[s] + a;
          const before = s === 0 || !trigrams ? undefined : slotPair[beforeStart[s] + a];
          if (before !== undefined) twoPair[state] = twoPairLevel.get(before * stride + slotPair[s]);
          below[state] = levelsOf(before, slotPair[s]);
        }
      }
      const chance = (state: number, next: number): number => {
        const lower = probability(below[state], next);
        const top = twoPair[state];
        return top ? smooth(top, next, lower) : lower;
      };
      const finish = new Float64Array(states);
      const weights = new Float64Array(widest);
      const nextState = (i: number, o: number, from: number) =>
        stateStart[optionSlot[o]] + (trigrams ? from - slotStart[i] : 0);

      for (let state = stateStart[slotStart[n]]; state < states; state++) finish[state] = chance(state, ROOT_EDGE);
      for (let i = n - 1; i >= 0; i--) {
        const first = optionStart[i];
        const count = optionStart[i + 1] - first;
        for (let s = slotStart[i]; s < slotStart[i + 1]; s++) {
          for (let state = stateStart[s]; state < stateStart[s + 1]; state++) {
            let sum = 0;
            for (let k = 0; k < count; k++) sum += chance(state, optionPair[first + k]) * finish[nextState(i, first + k, s)];
            finish[state] = sum;
          }
        }
      }

'''
D = base[:start] + D_BODY + base[end:]
open(S + "/varD" + F, "w").write(D)

# E: A without merging contexts whose seen levels are the same; each context number keeps its own list.
E = rep(base, '''    let levels = contextCache.get(context);
    if (!levels) {
      const found = contextLevels(before, last);
      const key = found.map((level) => {
        if (!levelNumbers.has(level)) levelNumbers.set(level, levelNumbers.size);
        return levelNumbers.get(level)!;
      }).join(" ");
      if (!sameLevels.has(key)) sameLevels.set(key, found);
      levels = sameLevels.get(key)!;
      contextCache.set(context, levels);
    }
    return levels;''', '''    let levels = contextCache.get(context);
    if (!levels) contextCache.set(context, levels = contextLevels(before, last));
    return levels;''')
import os
os.makedirs(S + "/varE/src", exist_ok=True)
open(S + "/varE" + F, "w").write(E)
# F: E without the shared lowest levels.
open(S + "/varF" + F, "w").write(rep(E, SHARED_OLD, SHARED_NEW))
