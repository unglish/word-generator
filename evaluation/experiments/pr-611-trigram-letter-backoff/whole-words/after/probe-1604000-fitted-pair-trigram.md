# Whole-word probe: legacy and `fitted-pair-trigram`, seeds from 1604000

5000 affixed words from 9667 consecutive seeds starting at 1604000 (bare words skipped). Sounds held fixed as in the packets.

## Self-checks

- Recorder word equals the default generator's word: 5000 of 5000.
- Replaying the after-writer steps on legacy's root gives the pipeline's word: 5000 of 5000.
- Legacy respelled on a rebuilt spell stream gives the same root: 5000 of 5000.

## Throws and fallbacks

- legacy: 0 throws (it is the pipeline that produced the word).
- fitted-pair-trigram: 0 throws.
- Roots with a sound the pair tables lack (the fitted writer spells it from the inventory fallback): 13 (0.3%); sounds ɜ; first seeds 1604243, 1605301, 1605985, 1606007, 1606339.
- Root selection fell back to the best attempt (no attempt accepted), the same for both writers here: 56 (1.1%).

## How the two words differ

Same word 1172 (23.4%); root only 3159 (63.2%); join too 669 (13.4%); error 0 (0.0%).

Legacy spells the root differently when it cannot see the suffix (same stream, no `following` or `attachment`): 213 of 5000. First seeds: 1604101, 1604147, 1604194, 1604247, 1604277.

First ten, as `seed · plan · root sounds · root seeing the suffix ← root blind to it`:

- 1604101 · root + -ed · ˈd əʊ s · doce ← doace
- 1604147 · root + -able · ˈf ɑ r k · forc ← fork
- 1604194 · root + -ing · w ɔ . t ɚ . ˈf ɔ r . d aɪ z · wotorfaurdis ← wotorfaurdise
- 1604247 · root + -s (es) · ˈk ɑ n . j ɚ s · canyors ← canyorce
- 1604277 · root + -ed · ˈs t r aɪ d · strid ← stride
- 1604313 · root + -ing · ˌh æ n . ˈf aɪ v · hanfife ← hanfive
- 1604333 · root + -ed · ˌt ʌ . ˈdʒ ɚ n s · tojarns ← tojarnse
- 1604358 · root + -ed · ˈr eɪ . k ə n s · rakens ← rakence
- 1604365 · root + -ing · ˈs ʌ n . ˌd əʊ z · sondos ← sondose
- 1604380 · root + -ing · ˈdʒ ɚ . g əʊ t · jergot ← jergote

Join-too rows: steps after the writer that fired for one writer and not the other (words).

- fitted-pair-trigram only: drop-silent-e: 284
- legacy only: drop-silent-e: 166
- fitted-pair-trigram only: budget-exceeded-cap-skipped: 85
- legacy only: y-to-i: 43
- suffix letters differ: 40
- legacy only: budget-exceeded-cap-skipped: 30
- legacy only: suffix-spelled-es: 24
- fitted-pair-trigram only: y-to-i: 22
- legacy only: double-consonant: 20
- fitted-pair-trigram only: double-consonant: 19
- fitted-pair-trigram only: suffix-spelled-es: 16
- fitted-pair-trigram only: unstressed-ic-to-ick: 11
- fitted-pair-trigram only: hard-c-to-ck: 9
- fitted-pair-trigram only: double-voiceless-s: 4
- fitted-pair-trigram only: collapse-triple-letter: 2
- legacy only: voiced-s-to-zz: 1

## How often each step after the writer fires

Counts are words; legacy over 5000, fitted-pair-trigram over 5000 that did not throw.

| step | legacy | fitted-pair-trigram |
|---|---|---|
| budget-exceeded-cap-skipped | 79 | 134 |
| collapse-triple-letter | 4 | 5 |
| double-consonant | 130 | 129 |
| double-voiceless-s | 3 | 8 |
| drop-silent-e | 582 | 709 |
| hard-c-to-ck | 0 | 24 |
| ity-diphthong-flattening (sound only, letters unchanged) | 2 | 2 |
| ity-velar-softening | 1 | 1 |
| medial-onset-doubler | 50 | 0 |
| suffix-spelled-es | 60 | 51 |
| unstressed-ic-to-ick | 0 | 15 |
| voiced-s-to-zz | 3 | 2 |
| y-to-i | 114 | 92 |

## Failure classes at the joins

Each example: seed, plan, root sounds, the word (parts joined with `·`), and the root's last letter groups as the writer spelled them (`letters=sounds`). First five in seed order.

| class | legacy | fitted-pair-trigram |
|---|---|---|
| consonant-y-left-before-a-non-i-suffix | 3 | 0 |
| doubled-a-letter-of-the-vowel-group | 7 | 7 |
| doubled-after-a-multi-letter-group | 1 | 2 |
| e-dropped-from-a-vowel-spelling | 56 | 50 |
| hard-c-before-e-i-y | 0 | 7 |
| hard-g-before-e-i-y | 7 | 7 |
| ii-at-join | 2 | 5 |
| soft-c-or-g-left-before-a-o-u | 1 | 3 |
| sound-changed-letters-kept:ity-diphthong-flattening | 2 | 2 |
| three-vowel-letters-at-prefix-join | 0 | 2 |
| three-vowel-letters-at-suffix-join | 26 | 48 |

### consonant-y-left-before-a-non-i-suffix

legacy: 3
- 1605324 · root + -ed · ˈg r aɪ · **gry·ed** · root written grye · g=g r=r ye=aɪ
- 1607503 · root + -ed · ˈk aɪ · **ky·ed** · root written kye · k=k ye=aɪ
- 1613060 · root + -ed · ˈs aɪ · **sy·ed** · root written sye · s=s ye=aɪ

fitted-pair-trigram: 0

### doubled-a-letter-of-the-vowel-group

legacy: 7
- 1604010 · root + -ed · d ɪ . ˈʃ ɚ · **dishirr·ed** · root written dishir · i=ɪ sh=ʃ ir=ɚ
- 1604251 · root + -ing · ˈf l ɚ · **flerr·ing** · root written fler · f=f l=l er=ɚ
- 1604444 · root + -ing · ˈw ɚ · **werr·ing** · root written wer · w=w er=ɚ
- 1605246 · in- + root + -er · ə . ˈl ɚ · **in·allurr·er** · root written allur · a=ə ll=l ur=ɚ
- 1606660 · root + -ing · s p ɛ . ˈs ɚ · **spesorr·ing** · root written spesor · e=ɛ c=s or=ɚ

fitted-pair-trigram: 7
- 1604010 · root + -ed · d ɪ . ˈʃ ɚ · **disherr·ed** · root written disher · i=ɪ sh=ʃ er=ɚ
- 1604444 · root + -ing · ˈw ɚ · **worr·ing** · root written wor · w=w or=ɚ
- 1605246 · in- + root + -er · ə . ˈl ɚ · **in·allerr·er** · root written aller · a=ə ll=l er=ɚ
- 1606660 · root + -ing · s p ɛ . ˈs ɚ · **spessorr·ing** · root written spessor · e=ɛ ss=s or=ɚ
- 1607993 · root + -ed · k ɚ . ˈb ɚ · **curburr·ed** · root written curbur · ur=ɚ b=b ur=ɚ

### doubled-after-a-multi-letter-group

legacy: 1
- 1609317 · root + -ed · ɛ . ˈt ɚ n · **eturenn·ed** · root written eturen · t=t ure=ɚ n=n

fitted-pair-trigram: 2
- 1606535 · in- + root + -ed · ˈk ɚ n · **in·colonn·ed** · root written colon · c=k olo=ɚ n=n
- 1613664 · root + -ing · ˈɪ n . ˌt æ f t · **intaffedd·ing** · root written intaffed · a=æ ffe=f d=t

### e-dropped-from-a-vowel-spelling

legacy: 56
- 1604158 · root + -al · ˈr eɪ . v ə . ˈt r ɛ · **rhavitr·al** · root written rhavitre · t=t r=r e=ɛ
- 1604368 · root + -ing · ˈs ɪ . ˌʃ u · **sishu·ing** · root written sishue · i=ɪ sh=ʃ ue=u
- 1604375 · root + -ing · ˈr aɪ . d u · **riedu·ing** · root written riedue · ie=aɪ d=d ue=u
- 1604589 · root + -est · ˈɪ n . ˌt u · **intu·est** · root written intue · n=n t=t ue=u
- 1605049 · root + -ed · ˈn ɑ . ˌk i: · **nake·ed** · root written nakee · a=ɑ k=k ee=i:

fitted-pair-trigram: 50
- 1604158 · root + -al · ˈr eɪ . v ə . ˈt r ɛ · **ravetr·al** · root written ravetre · t=t r=r e=ɛ
- 1604368 · root + -ing · ˈs ɪ . ˌʃ u · **sissu·ing** · root written sissue · i=ɪ ss=ʃ ue=u
- 1604375 · root + -ing · ˈr aɪ . d u · **ridu·ing** · root written ridue · i=aɪ d=d ue=u
- 1604396 · root + -ed · ɪ . ˈs ɛ . z ɛ . n i: · **esesen·ed** · root written esesene · e=ɛ n=n e=i:
- 1604558 · root + -ing · ə . ˈð ɚ . t i: · **otherte·ing** · root written othertee · er=ɚ t=t ee=i:

### hard-c-before-e-i-y

legacy: 0

fitted-pair-trigram: 7
- 1607299 · root + -er · ˈg ɪ n . t aɪ k · **gintic·er** · root written gintic · t=t i=aɪ c=k
- 1607923 · root + -ed · ˈɪ . z ɔ . t ɚ k · **esotterc·ed** · root written esotterc · tt=t er=ɚ c=k
- 1608226 · root + -ed · ˈɛ k · **ec·ed** · root written ec · e=ɛ c=k
- 1608398 · pre- + root + -er · ˈθ i: . t ɚ k · **pre·theaterc·er** · root written theaterc · t=t er=ɚ c=k
- 1609612 · root + -ed · k ɑ . ˈdʒ ɑ . t ɚ . f æ k · **cogatterfac·ed** · root written cogatterfac · f=f a=æ c=k

### hard-g-before-e-i-y

legacy: 7
- 1608746 · mis- + root + -ed · ˈd ɑ g · **mis·daug·ed** · root written daug · d=d au=ɑ g=g
- 1609510 · root + -er · ˈs l æ . k ɑ g · **slacag·er** · root written slacag · c=k a=ɑ g=g
- 1609887 · root + -ed · ˈf ɛ g · **feag·ed** · root written feag · f=f ea=ɛ g=g
- 1611490 · root + -ed · ˈi: g · **eg·ed** · root written ege · ea=i: g=g
- 1611909 · root + -ing · p r ə . ˈb ɛ . l ə . l ə . f ɔ g · **prabbelilufog·ing** · root written prabbelilufog · f=f o=ɔ g=g

fitted-pair-trigram: 7
- 1604023 · root + -ing · ˈʌ . t eɪ g · **utag·ing** · root written utag · t=t a=eɪ g=g
- 1609510 · root + -er · ˈs l æ . k ɑ g · **slacog·er** · root written slacog · c=k o=ɑ g=g
- 1609887 · root + -ed · ˈf ɛ g · **feag·ed** · root written feag · f=f ea=ɛ g=g
- 1611490 · root + -ed · ˈi: g · **eag·ed** · root written eag · ea=i: g=g
- 1611909 · root + -ing · p r ə . ˈb ɛ . l ə . l ə . f ɔ g · **probellilephog·ing** · root written probellilephog · ph=f o=ɔ g=g

### ii-at-join

legacy: 2
- 1605559 · root + -ity · ˈs æ . g ə k . ˈt i: · **sagicti·ity** · root written sagictie · c=k t=t ie=i:
- 1610512 · root + -ing · ˈθ r eɪ · **thrai·ing** · root written thrai · th=θ r=r ai=eɪ

fitted-pair-trigram: 5
- 1606179 · in- + root + -ity · ˈv eɪ · **in·vei·ity** · root written vei · v=v ei=eɪ
- 1606799 · root + -ing · ɛ . ˈr ɪ . b aɪ · **eribbi·ing** · root written eribbi · i=ɪ bb=b i=aɪ
- 1611473 · root + -ing · ˈtʃ i: · **chi·ing** · root written chie · ch=tʃ ie=i:
- 1613013 · in (im)- + root + -ing · b r aɪ . ˈk eɪ . t aɪ · **im·bricati·ing** · root written bricatie · a=eɪ t=t ie=aɪ
- 1613436 · root + -ing · r aɪ m . ˈp aɪ · **rimpi·ing** · root written rimpi · m=m p=p i=aɪ

### soft-c-or-g-left-before-a-o-u

legacy: 1
- 1607426 · root + -able · ˈw i: k · **wec·able** · root written wece · w=w ea=i: c=k

fitted-pair-trigram: 3
- 1606385 · root + -ary · ˈθ r æ . ˈk ɛ · **thracc·ary** · root written thracce · a=æ cc=k e=ɛ
- 1608911 · root + -able · ˈs t ɔ . d aɪ . d ɚ ʒ . ə n s · **staudidersionc·able** · root written staudidersionce · o=ə n=n ce=s
- 1608955 · root + -able · b ɪ . ˈt ɚ . s ə n s · **bitorcenc·able** · root written bitorcence · e=ə n=n ce=s

### sound-changed-letters-kept:ity-diphthong-flattening

legacy: 2
- 1604612 · root + -ity · n ɪ . ˈl eɪ n . d ɑ . t aɪ l d · **nilaindatild·ity** · root written nilaindatild · i=aɪ l=l d=d
- 1611668 · root + -ity · ˈb ɑ . ˌk aɪ z · **bokis·ity** · root written bokise · k=k i=aɪ s=z

fitted-pair-trigram: 2
- 1604612 · root + -ity · n ɪ . ˈl eɪ n . d ɑ . t aɪ l d · **nillandottild·ity** · root written nillandottild · i=aɪ l=l d=d
- 1611668 · root + -ity · ˈb ɑ . ˌk aɪ z · **bachis·ity** · root written bachise · ch=k i=aɪ se=z

### three-vowel-letters-at-prefix-join

legacy: 0

fitted-pair-trigram: 2
- 1609875 · re- + root · ˈɑ . ˌθ i: v · **re·authieve** · root written authieve · th=θ ie=i: ve=v
- 1611951 · re- + root + -ed · ˈɑ . b ɚ v · **re·auburv·ed** · root written auburve · b=b ur=ɚ ve=v

### three-vowel-letters-at-suffix-join

legacy: 26
- 1604106 · root + -ing · ˈp r u · **proo·ing** · root written proo · p=p r=r oo=u
- 1604367 · root + -ing · ˈg əʊ ʒ . ə · **goasia·ing** · root written goasia · oa=əʊ si=ʒ a=ə
- 1604473 · root + -ed · ˈv ɛ . ʃ ə · **vetia·ed** · root written vetia · e=ɛ ti=ʃ a=ə
- 1604857 · root + -ed · ˈs p ɑ · **spau·ed** · root written spau · s=s p=p au=ɑ
- 1605154 · root + -est · ˈk r ɑ · **crau·est** · root written crau · c=k r=r au=ɑ

fitted-pair-trigram: 48
- 1604135 · root + -ed · ˈw ɑ . ˌl ɪ . ʃ ə · **wolitia·ed** · root written wolitia · i=ɪ ti=ʃ a=ə
- 1604209 · root + -ing · ˈr ɪ . ʃ ə · **ritia·ing** · root written ritia · i=ɪ ti=ʃ a=ə
- 1604367 · root + -ing · ˈg əʊ ʒ . ə · **gosia·ing** · root written gosia · o=əʊ si=ʒ a=ə
- 1604473 · root + -ed · ˈv ɛ . ʃ ə · **vecia·ed** · root written vecia · e=ɛ ci=ʃ a=ə
- 1604548 · root + -ing · ˈs p əʊ . ʃ ə · **spotia·ing** · root written spotia · o=əʊ ti=ʃ a=ə

## Affix plans in the sample

- root + -s: 1977
- root + -ed: 821
- root + -ing: 788
- root + -er: 267
- root + -ly: 167
- re- + root + -s: 58
- re- + root: 58
- root + -al: 55
- root + -able: 54
- root + -ness: 46
- root + -est: 40
- un- + root: 37
- root + -ity: 36
- in- + root: 35
- root + -ment: 32
- root + -ive: 30
- un- + root + -s: 30
- dis- + root: 29
- root + -ful: 27
- in- + root + -s: 25
- re- + root + -ing: 25
- re- + root + -ed: 22
- root + -less: 20
- root + -ism: 16
- dis- + root + -s: 15
- out- + root + -s: 15
- root + -ist: 15
- root + -ize: 15
- un- + root + -ing: 13
- root + -ous: 13
- un- + root + -ed: 11
- over- + root: 11
- mis- + root: 11
- mis- + root + -s: 10
- in- + root + -ed: 10
- in- + root + -ing: 10
- pre- + root: 9
- out- + root: 9
- root + -ary: 9
- re- + root + -er: 8
- over- + root + -s: 8
- pre- + root + -s: 7
- over- + root + -ing: 7
- out- + root + -ed: 7
- in- + root + -er: 6
- dis- + root + -ing: 6
- re- + root + -ly: 6
- over- + root + -ed: 6
- mis- + root + -ed: 5
- un- + root + -er: 4
- out- + root + -ing: 4
- pre- + root + -ed: 4
- dis- + root + -ly: 4
- in- + root + -ly: 3
- re- + root + -ment: 3
- dis- + root + -ed: 3
- root + -ory: 2
- mis- + root + -ing: 2
- root + -tion: 2
- out- + root + -ly: 2
- re- + root + -ity: 1
- un- + root + -est: 1
- in- + root + -ity: 1
- over- + root + -er: 1
- over- + root + -ity: 1
- over- + root + -ly: 1
- in- + root + -ize: 1
- re- + root + -ness: 1
- dis- + root + -ful: 1
- dis- + root + -er: 1
- out- + root + -ness: 1
- pre- + root + -er: 1
- root + -ian: 1
- in- + root + -al: 1
- in- + root + -ness: 1
- in- + root + -able: 1
- in- + root + -ment: 1
- over- + root + -est: 1
- root + -ery: 1
- over- + root + -ness: 1
- root + -ial: 1
- mis- + root + -al: 1
- un- + root + -ory: 1
- in- + root + -ism: 1
- over- + root + -ory: 1
- over- + root + -ous: 1
- re- + root + -ive: 1
- over- + root + -ism: 1
- re- + root + -est: 1
- dis- + root + -ness: 1
