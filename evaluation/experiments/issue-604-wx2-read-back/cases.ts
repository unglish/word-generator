/**
 * Witnesses and controls from #504, #507, #536 and #488.
 *
 * `sounds` uses the aligned corpus's symbols. Where an issue gives IPA, it is
 * copied with stress and syllable marks dropped and /kʰ/ written /k/
 * (`source: "issue"`). Where an issue gives only a gloss ("jack", "ends like
 * joys") or nothing, the sounds are a hand transcription that keeps the issue's
 * stated sound for the faulty unit and reads every other letter in its most
 * ordinary way (`source: "loose"`). Dictionary controls have no `sounds`: they
 * take the root's aligned sounds, or else the first CMU pronunciation mapped
 * through the corpus's own token-to-sound table (`source: "cmu"`).
 *
 * `kind`:
 *  - `witness`: a generated spelling the issue says cues the wrong sound. Must flag.
 *  - `control`: a dictionary word the issue names as a correct pattern. Must pass.
 *  - `exception`: a dictionary word the issue names as an English exception
 *    (`of`, `gaol`). Either verdict is acceptable; reported, not judged.
 *  - `added`: a dictionary control this spike adds for a pattern the issue
 *    names without listing words. Must pass.
 */
export interface Case {
  issue: number;
  kind: "witness" | "control" | "exception" | "added";
  spelling: string;
  sounds?: string;
  source?: "issue" | "loose";
  /** The unit the issue blames, as letters=/sounds/. */
  target?: string;
}

export const CASES: Case[] = [
  // #504: soft g before a/o/u, for /dʒ/ and /ʒ/.
  { issue: 504, kind: "witness", spelling: "gack", sounds: "dʒ æ k", source: "loose", target: "g=/dʒ/" },
  { issue: 504, kind: "witness", spelling: "gane", sounds: "dʒ eɪ n", source: "loose", target: "g=/dʒ/" },
  { issue: 504, kind: "witness", spelling: "gavishy", sounds: "dʒ æ v ə ʃ i:", source: "issue", target: "g=/dʒ/" },
  { issue: 504, kind: "witness", spelling: "chogoys", sounds: "tʃ ɔ dʒ ɔɪ z", source: "loose", target: "g=/dʒ/" },
  { issue: 504, kind: "witness", spelling: "itagable", sounds: "ɪ t ə dʒ ə b ə l", source: "loose", target: "g=/dʒ/" },
  { issue: 504, kind: "witness", spelling: "eloongable", sounds: "ɪ l u n dʒ ə b ə l", source: "loose", target: "g=/dʒ/" },
  { issue: 504, kind: "witness", spelling: "opirgidedgal", sounds: "əʊ p ɚ g ɪ d ɛ dʒ ə l", source: "loose", target: "dg=/dʒ/" },
  { issue: 504, kind: "witness", spelling: "fagoss", sounds: "f æ ʒ ə s", source: "issue", target: "g=/ʒ/" },
  { issue: 504, kind: "witness", spelling: "cogar", sounds: "k əʊ ʒ ɚ", source: "issue", target: "g=/ʒ/" },
  { issue: 504, kind: "witness", spelling: "magorly", sounds: "m ɑ ʒ ɚ l i:", source: "issue", target: "g=/ʒ/" },
  { issue: 504, kind: "witness", spelling: "itegurk", sounds: "ɪ t ɛ ʒ ɚ k", source: "loose", target: "g=/ʒ/" },
  { issue: 504, kind: "witness", spelling: "turnmaisegorrer", sounds: "t ɚ n m eɪ s ɛ ʒ ɔ r ɚ", source: "loose", target: "g=/ʒ/" },
  { issue: 504, kind: "witness", spelling: "sproggiligat", sounds: "s p r ɔ g ɪ l ɪ ʒ æ t", source: "loose", target: "g=/ʒ/" },
  { issue: 504, kind: "control", spelling: "jack" },
  { issue: 504, kind: "control", spelling: "jane" },
  { issue: 504, kind: "control", spelling: "joys" },
  { issue: 504, kind: "control", spelling: "manageable" },
  { issue: 504, kind: "control", spelling: "genre" },
  { issue: 504, kind: "control", spelling: "regime" },
  { issue: 504, kind: "added", spelling: "gem" },
  { issue: 504, kind: "added", spelling: "giant" },
  { issue: 504, kind: "added", spelling: "gap" },
  { issue: 504, kind: "exception", spelling: "gaol", sounds: "dʒ eɪ l", source: "loose" },
  { issue: 504, kind: "exception", spelling: "margarine" },
  { issue: 504, kind: "exception", spelling: "algae" },

  // #507: /v/ written f or fe at the end of a root, ph in an onset.
  { issue: 507, kind: "witness", spelling: "safe", sounds: "s ɑ v", source: "issue", target: "fe=/v/" },
  { issue: 507, kind: "witness", spelling: "brofe", sounds: "b r ɑ v", source: "issue", target: "fe=/v/" },
  { issue: 507, kind: "witness", spelling: "acowfe", sounds: "ɑ k aʊ v", source: "issue", target: "fe=/v/" },
  { issue: 507, kind: "witness", spelling: "staldife", sounds: "s t ɑ l d ɪ v", source: "issue", target: "fe=/v/" },
  { issue: 507, kind: "witness", spelling: "gofe", sounds: "g ɔ v", source: "issue", target: "fe=/v/" },
  { issue: 507, kind: "witness", spelling: "bodilfed", sounds: "b ɔ d ɪ l v d", source: "issue", target: "f=/v/" },
  { issue: 507, kind: "witness", spelling: "sofing", sounds: "s ʌ v ɪ ŋ", source: "issue", target: "f=/v/" },
  { issue: 507, kind: "witness", spelling: "urcteefer", sounds: "ɚ k t i: v ɚ", source: "issue", target: "f=/v/" },
  { issue: 507, kind: "witness", spelling: "phunied", sounds: "v ʌ n i: d", source: "issue", target: "ph=/v/" },
  { issue: 507, kind: "witness", spelling: "pherlorb", sounds: "v ɛ r l ɚ b", source: "issue", target: "ph=/v/" },
  { issue: 507, kind: "witness", spelling: "phalbrel", sounds: "v æ l b r ɪ l", source: "issue", target: "ph=/v/" },
  { issue: 507, kind: "witness", spelling: "shephor", sounds: "ʃ ɛ v ɚ", source: "issue", target: "ph=/v/" },
  { issue: 507, kind: "control", spelling: "safe" },
  { issue: 507, kind: "control", spelling: "life" },
  { issue: 507, kind: "control", spelling: "knife" },
  { issue: 507, kind: "added", spelling: "brave" },
  { issue: 507, kind: "added", spelling: "love" },
  { issue: 507, kind: "added", spelling: "phone" },
  { issue: 507, kind: "exception", spelling: "of" },
  { issue: 507, kind: "exception", spelling: "thereof" },
  { issue: 507, kind: "exception", spelling: "stephen" },

  // #536: /k/ written ch in ordinary roots.
  { issue: 536, kind: "witness", spelling: "suchetands", sounds: "s u k ɪ t ə n d z", source: "issue", target: "ch=/k/" },
  { issue: 536, kind: "witness", spelling: "vucheaneet", sounds: "v ʌ k ɛ n i: t", source: "issue", target: "ch=/k/" },
  { issue: 536, kind: "control", spelling: "chorus" },
  { issue: 536, kind: "control", spelling: "chemist" },
  { issue: 536, kind: "added", spelling: "orchestra" },
  { issue: 536, kind: "added", spelling: "ache" },
  { issue: 536, kind: "added", spelling: "school" },

  // #488: coda /ʃ/ written ch.
  { issue: 488, kind: "witness", spelling: "cechvunded", sounds: "s ɛ ʃ v ʊ n d ɪ d", source: "issue", target: "ch=/ʃ/" },
  { issue: 488, kind: "witness", spelling: "sachto", sounds: "s æ ʃ t əʊ", source: "loose", target: "ch=/ʃ/" },
  { issue: 488, kind: "witness", spelling: "pechpaintion", sounds: "p ɛ ʃ p eɪ n ʃ ə n", source: "loose", target: "ch=/ʃ/" },
  { issue: 488, kind: "witness", spelling: "cuchgons", sounds: "k ʌ ʃ g ə n z", source: "loose", target: "ch=/ʃ/" },
  { issue: 488, kind: "witness", spelling: "roochwoous", sounds: "r u ʃ w u ə s", source: "loose", target: "ch=/ʃ/" },
  { issue: 488, kind: "witness", spelling: "guchjaer", sounds: "g ʌ ʃ dʒ eɪ ɚ", source: "loose", target: "ch=/ʃ/" },
  { issue: 488, kind: "witness", spelling: "kailchjovses", sounds: "k eɪ l ʃ dʒ əʊ v s ɪ z", source: "loose", target: "ch=/ʃ/" },
  { issue: 488, kind: "witness", spelling: "rehichjoocary", sounds: "r ɪ h ɪ ʃ dʒ u k ɚ i:", source: "loose", target: "ch=/ʃ/" },
  { issue: 488, kind: "control", spelling: "chef" },
  { issue: 488, kind: "control", spelling: "machine" },
  { issue: 488, kind: "control", spelling: "niche" },
  { issue: 488, kind: "control", spelling: "cache" },
  { issue: 488, kind: "control", spelling: "ashtray" },
  { issue: 488, kind: "control", spelling: "fishnet", sounds: "f ɪ ʃ n ɛ t", source: "loose" },
  { issue: 488, kind: "control", spelling: "mushroom" },
];

/** CMU token → corpus sound, learned from the aligned corpus's own `tokens`. */
export function tokenTable(alignedText: string): Map<string, string> {
  const table = new Map<string, string>();
  for (const line of alignedText.trim().split("\n")) {
    for (const pair of (JSON.parse(line) as { pairs: Array<{ tokens: string[]; sounds: string[] }> }).pairs) {
      pair.tokens.forEach((token, k) => {
        const seen = table.get(token);
        if (seen !== undefined && seen !== pair.sounds[k]) throw new Error(`Token ${token} maps to ${seen} and ${pair.sounds[k]}`);
        table.set(token, pair.sounds[k]);
      });
    }
  }
  return table;
}

/** First CMU pronunciation of `spelling`, in corpus sounds. */
export function cmuSounds(cmuText: string, table: Map<string, string>, spelling: string): string[] {
  const line = cmuText.split("\n").find(row => row.startsWith(`${spelling} `));
  if (!line) throw new Error(`${spelling} is not in CMUdict`);
  return line.split("#")[0].trim().split(/\s+/).slice(1).map(token => {
    const sound = table.get(token);
    if (sound === undefined) throw new Error(`No corpus sound for ${token} in ${spelling}`);
    return sound;
  });
}
