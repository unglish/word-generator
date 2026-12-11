# Count the vowel before each /ŋ/ in the first CMU pronunciation of each
# ordinary English spelling (data/cmu/ordinary/spellings.txt, 45,904 types).
# Usage: python3 -I cmu-ng.py <cmudict.dict> <spellings.txt>
import sys, collections

cmu_path, spell_path = sys.argv[1:3]
ordinary = set(open(spell_path).read().split())
first = {}
for line in open(cmu_path, encoding="utf-8"):
    line = line.split("#")[0].strip()
    if not line:
        continue
    word, *phones = line.split()
    if "(" in word or word in first:
        continue
    first[word] = [p.rstrip("012") for p in phones]

ipa = {"AA": "ɑ", "AE": "æ", "AH": "ə", "AO": "ɔ", "AW": "aʊ", "AY": "aɪ", "EH": "ɛ",
       "ER": "ɜ", "EY": "eɪ", "IH": "ɪ", "IY": "i:", "OW": "əʊ", "OY": "ɔɪ", "UH": "ʊ", "UW": "u"}
counts = collections.Counter()
examples = collections.defaultdict(list)
words = 0
for word in sorted(ordinary):
    phones = first.get(word)
    if phones is None:
        continue
    words += 1
    for i, p in enumerate(phones):
        if p != "NG" or i == 0:
            continue
        prev = phones[i - 1]
        v = ipa.get(prev, "C:" + prev)
        counts[v] += 1
        if len(examples[v]) < 8:
            examples[v].append(f"{word} /{' '.join(phones)}/")

banned = ["i:", "u", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "ɜ", "ʊ"]
total = sum(counts.values())
print(f"ordinary spellings with a CMU entry: {words}; /ŋ/ tokens: {total}")
for v, n in counts.most_common():
    mark = "BANNED" if v in banned else ""
    print(f"{v:6} {n:6} {100*n/total:6.2f}% {mark:6} {'; '.join(examples[v][:8])}")
for v in banned:
    if v not in counts:
        print(f"{v:6} {0:6}   0.00% BANNED")
