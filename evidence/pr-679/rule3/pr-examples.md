# #486 group A: 20 changed words, main (a7d105f8) vs fix/486-rare-writer-pairs

200,000 paired words, seeds 0-199,999, `generateWord({ seed, trace: true })`.
7,541 words change spelling. The 20 below are drawn from all of them with a
fixed shuffle (LCG seed 486). Sounds are a plain respelling, stressed syllable
in capitals.

| seed | sounds | main | branch |
|---:|---|---|---|
| 880 | TEV-luhn | `tevilon` | `tevelon` |
| 19367 | UR-hee | `arrhy` | `orhy` |
| 19878 | dis-seye-fuh-SHEYE-fik-luhs | `disscificiphicless` | `disscifishyphicless` |
| 32815 | si-NEK-spuhn-teyenz | `scenexpentines` | `synexpentines` |
| 37258 | HEYE-taynd | `heightaind` | `hytaind` |
| 51899 | DIZ-iz | `dizzes` | `dizes` |
| 56576 | AHD-id | `odded` | `oded` |
| 59574 | SPA-sweyed | `spassoyed` | `spassewhied` |
| 65280 | DAH-doo-ing | `dadieuing` | `dodooing` |
| 85387 | KU-bawrd | `cupboard` | `couboard` |
| 89997 | in-GIKS | `ingics` | `inguicks` |
| 100991 | stuh-puhl-TAWR-juhn | `stopletorgen` | `stopletordin` |
| 102874 | frek-suh-TUP-tur | `frexhitapter` | `frexetupter` |
| 128859 | DAHR-muhnz | `dharmans` | `darmans` |
| 139508 | BAH-leye-teez | `balities` | `balighties` |
| 151577 | sheek | `sheikh` | `chic` |
| 161394 | FUU-reez | `fuhries` | `furies` |
| 171694 | ne-ree-KOH-guhs | `narakeogus` | `nariechogus` |
| 183598 | suhn-DOWZ | `sandhows` | `sandowse` |
| 194734 | FUU-rohz | `fuhrows` | `furrows` |

## New problems seen

- `ewh` for "w": 59574 SPA-sweyed `spassoyed` -> `spassewhied`.
- `d` for "j" before a weak vowel written `i`: 100991 stuh-puhl-TAWR-juhn
  `stopletorgen` -> `stopletordin`, which reads TAWR-din.
- "ayt-th" at a root's end is now `teth`: `maths` -> `mateths` (MAYTTH),
  `raighth` -> `rateth`; 36 words in 200,000. Main wrote `t` + `h`.
- A stressed final `dd` is gone (only *add* and *odd* hold it):
  `unadd` -> `unad`, `odded` -> `oded`, `outodds` -> `outods`.
- `aye` for "eye" is gone (only *aye* holds it); a whole word "eye" is now
  `i`, `eye` or other spellings.
- `ugh` for "f" is gone (*laugh*, *cough*, *laughter*, *laughingstock*):
  `laughs` -> `laphs`, `cough` -> `caff`.
- Bare monosyllables get shorter: three-letter share on the quality
  development streams 16.31% -> 16.58% (dictionary stems 15.43%).
