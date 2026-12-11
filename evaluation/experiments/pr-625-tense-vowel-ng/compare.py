# Compare two paired-seed dumps from tools/dump.mts for issue #463.
# Usage: python3 -I compare.py <before.jsonl> <after.jsonl> [examples=24]
import sys, json, collections, random

BANNED = {"i:", "u", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "ɜ", "ʊ"}


def load(path):
    rows = {}
    for line in open(path, encoding="utf-8"):
        r = json.loads(line)
        rows[r["seed"]] = r
    return rows


def banned_root_rimes(r):
    out = []
    for s in r.get("root") or []:
        if "ŋ" in s["c"] and any(n in BANNED for n in s["n"]):
            out.append("".join(s["n"]) + " " + " ".join(s["c"]))
    return out


def banned_any_rimes(r):
    return [s for s in (r.get("full") or []) if "ŋ" in s["c"] and any(n in BANNED for n in s["n"])]


def ng_coda_syllables(r, key):
    return sum(1 for s in (r.get(key) or []) if "ŋ" in s["c"])


def syllables(r, key):
    return len(r.get(key) or [])


before, after = load(sys.argv[1]), load(sys.argv[2])
n_examples = int(sys.argv[3]) if len(sys.argv) > 3 else 24
seeds = sorted(set(before) & set(after))
print(f"paired seeds: {len(seeds)} ({seeds[0]}..{seeds[-1]})")
print(f"threw: before {sum('error' in before[s] for s in seeds)}, after {sum('error' in after[s] for s in seeds)}")
for label, rows in (("before", before), ("after", after)):
    hit = [s for s in seeds if banned_root_rimes(rows[s])]
    anyhit = [s for s in seeds if banned_any_rimes(rows[s])]
    by = collections.Counter(x.split()[0] for s in hit for x in banned_root_rimes(rows[s]))
    rs = sum(syllables(rows[s], "root") for s in seeds)
    ng = sum(ng_coda_syllables(rows[s], "root") for s in seeds)
    fs = sum(syllables(rows[s], "full") for s in seeds)
    fng = sum(ng_coda_syllables(rows[s], "full") for s in seeds)
    words_ng = sum(1 for s in seeds if "ŋ" in rows[s].get("ipa", ""))
    print(f"{label}: words with a banned root rime {len(hit)}; any syllable incl. affixes {len(anyhit)}; by nucleus {dict(by.most_common())}")
    print(f"{label}: root syllables with /ŋ/ in coda {ng}/{rs} = {100*ng/rs:.3f}%; all syllables {fng}/{fs} = {100*fng/fs:.3f}%; words containing /ŋ/ {words_ng} = {100*words_ng/len(seeds):.3f}%")

changed = [s for s in seeds if before[s].get("w") != after[s].get("w") or before[s].get("ipa") != after[s].get("ipa")]
fixed = [s for s in seeds if banned_root_rimes(before[s])]
print(f"words changed (spelling or IPA): {len(changed)} = {100*len(changed)/len(seeds):.4f}%")
print(f"changed seeds that had a banned root rime before: {sum(1 for s in changed if s in set(fixed))} of {len(fixed)}")
collateral = [s for s in changed if s not in set(fixed)]
print(f"changed seeds without a banned root rime before: {len(collateral)} {collateral[:20]}")


def syl_str(s):
    return "".join(s["o"]) + "." + "".join(s["n"]) + "." + "".join(s["c"])


# Which rime replaced the banned one: compare the root syllable at the same index.
replacement = collections.Counter()
replacement_vowel = collections.Counter()
same_shape = 0
for s in fixed:
    b, a = before[s].get("root") or [], after[s].get("root") or []
    for i, sb in enumerate(b):
        if not ("ŋ" in sb["c"] and any(n in BANNED for n in sb["n"])):
            continue
        sa = a[i] if i < len(a) else None
        if sa is None:
            replacement["(syllable gone)"] += 1
            continue
        if sa["o"] == sb["o"]:
            same_shape += 1
        key = f"{''.join(sb['n'])} {' '.join(sb['c'])} -> {''.join(sa['n'])} {' '.join(sa['c'])}"
        replacement[key] += 1
        replacement_vowel[("".join(sa["n"]), "ŋ" in sa["c"])] += 1
print("replacement rime at the same root syllable (onset unchanged in %d):" % same_shape)
for k, v in replacement.most_common():
    print(f"  {v:3}  {k}")
print("replacement nucleus (keeps /ŋ/?):")
for (v, keeps), n in replacement_vowel.most_common():
    print(f"  {n:3}  {v}  {'keeps ŋ' if keeps else 'no ŋ'}")

# Repairs that produced the banned pair before.
src = collections.Counter()
for s in fixed:
    src[",".join(before[s].get("repairs") or []) or "(none)"] += 1
print("repairs recorded on the banned-rime words before:", dict(src.most_common()))

rng = random.Random(463)
picked = sorted(rng.sample(fixed, min(n_examples, len(fixed))))
print("\n| seed | before | IPA before | after | IPA after |")
print("|---:|---|---|---|---|")
for s in picked:
    b, a = before[s], after[s]
    print(f"| {s} | {b.get('w')} | /{b.get('ipa')}/ | {a.get('w')} | /{a.get('ipa')}/ |")

print("\nall changed seeds:")
for s in changed:
    b, a = before[s], after[s]
    tag = "fixed" if s in set(fixed) else "COLLATERAL"
    print(f"{s}\t{tag}\t{b.get('w')}\t/{b.get('ipa')}/\t{a.get('w')}\t/{a.get('ipa')}/\t{','.join(a.get('repairs') or [])}")
