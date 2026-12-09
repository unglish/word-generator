# Per-rule measures, sounds held fixed

- Generated: 20000 consecutive seeds from 4604000 (every word; 10384 affixed). Each seed's root sounds are the default generator's. `legacy` is the default generator's own word. The trigram (`fitted-pair-trigram`) spells the same root on the same spell stream, sees the same suffix, and then runs what a fitted config runs after the writer: the join rules, the budget check and the consonant-letter cap. No gap spellings, no medial onset doubler.
- Dictionary: 0 audited CMU roots from the writer alignment (`aligned.jsonl`, one vote each), letters grouped as the aligner grouped them. **Not available in this run.**
- "words" rows count words that show the pattern, over the words where it can occur. "positions" rows count sites. Examples: the first five in seed order (dictionary: alphabetical), with each root's letter groups as `letters=sounds`. Legacy groups after a rewrite can own several sounds; a group with `∅` owns letters no sound claims.

## Spelling rules

### rule:nc-to-nk

Rules: `nc-to-nk`. The rule's pattern `nc(?=[^eiyaouhlr]|$)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 13 / 20000 (0.07%) | – |

trigram:
- 4604592 · **lanc·s** /læŋks/ · root l=l a=æ n=ŋ c=k
- 4604674 · **dracianct·s** /ˈdreɪ.ʃəŋkts/ · root d=d r=r a=eɪ ci=ʃ a=ə n=ŋ c=k t=t
- 4605400 · **chalwinc** /ˈtʃæl.wɪŋk/ · root ch=tʃ a=æ l=l w=w i=ɪ n=ŋ c=k
- 4605509 · **kunct·ing** /ˈkʰuŋkt.ɪŋ/ · root k=k u=u n=ŋ c=k t=t
- 4606693 · **sinct·ed** /ˈsi:ŋkt.əd/ · root s=s i=i: n=ŋ c=k t=t

### rule:ae-hard-c-to-k

Rules: `ae-hard-c-to-k`. The rule's pattern `(?<=ae)(ck?)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 1 / 20000 (0.01%) | – |

trigram:
- 4616409 · **braectile** /ˈbreɪk.tʰəl/ · root b=b r=r ae=eɪ c=k t=t i=ə le=l

### rule:ae-hard-g-to-gue

Rules: `ae-hard-g-to-gue`. The rule's pattern `(a)(e)(g)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:ie-ue-hard-c-to-k

Rules: `ie-ue-hard-c-to-k`. The rule's pattern `(?<=[iu]e)(ck?)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:magic-e

Rules: `magic-e`. The rule's pattern `([aiouy])(e)([bcdfghjklmnpqrstvwxyz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 54 / 20000 (0.27%) | – |

trigram:
- 4604417 · **tiedly** /ˈtʰaɪd.li:/ · root t=t ie=aɪ d=d l=l y=i:
- 4604720 · **suggoed·s** /ˈsʌˌdʒəʊdz/ · root s=s u=ʌ gg=dʒ oe=əʊ d=d
- 4605494 · **tastruel** /tʰæˈstrul/ · root t=t a=æ s=s t=t r=r ue=u l=l
- 4605844 · **eyebsaint·s** /ˈaɪbˌseɪnts/ · root eye=aɪ b=b s=s ai=eɪ n=n t=t
- 4606172 · **eyepswilk** /ˈaɪp.swəlk/ · root eye=aɪ p=p s=s w=w i=ɪ l=l k=k

### rule:magic-e-ie-ue

Rules: `magic-e-ie-ue`. The rule's pattern `([iu])(e)([bcdfghjklmnpqrstvwxyz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 26 / 20000 (0.13%) | – |

trigram:
- 4604417 · **tiedly** /ˈtʰaɪd.li:/ · root t=t ie=aɪ d=d l=l y=i:
- 4605494 · **tastruel** /tʰæˈstrul/ · root t=t a=æ s=s t=t r=r ue=u l=l
- 4606985 · **dis·vied·s** /ˌdɪsˈvaɪdz/ · root v=v ie=aɪ d=d
- 4607746 · **dearydues·ed** /ˈdɪ.ri:ˌduzd/ · root d=d ea=ɪ r=r y=i: d=d ue=u s=z
- 4608216 · **horrelied·ed** /ˈhɔ.rə.laɪd.ɪd/ · root h=h o=ɔ rr=r e=ə l=l ie=aɪ d=d

### rule:ie-ue-before-e-coda

Rules: `ie-ue-before-e-coda`. The rule's pattern `([iu])(e)([bcdfgjklmnpqrstvz]e)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 3 / 20000 (0.01%) | – |

trigram:
- 4607143 · **fesiev·ing** /ˈfɛ.saɪv.ɪŋ/ · root f=f e=ɛ s=s ie=aɪ ve=v
- 4608380 · **effenouem·ed** /ˈɪ.fɪ.numd/ · root e=ɪ ff=f e=ɛ n=n oue=u me=m
- 4608561 · **fluttenoueme·s** /fləˈtʰɛ.numz/ · root f=f l=l u=ʌ tt=t e=ɛ n=n oue=u me=m

### rule:ae-before-e-coda

Rules: `ae-before-e-coda`. The rule's pattern `(a)(e)([bcdfghjklmnpqrstvwxz]u?e|nge)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:ae-unsplit-to-ai

Rules: `ae-unsplit-to-ai`. The rule's pattern `(a)(e)([a-z]+)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 5 / 20000 (0.03%) | – |

trigram:
- 4607280 · **maeld** /meɪld/ · root m=m ae=eɪ l=l d=d
- 4614923 · **praet·ed** /ˈpʰri:t.əd/ · root p=p r=r ae=i: t=t
- 4616409 · **braectile** /ˈbreɪk.tʰəl/ · root b=b r=r ae=eɪ c=k t=t i=ə le=l
- 4617152 · **aeskson·s** /ˈɛsk.sənz/ · root ae=ɛ s=s k=k s=s o=ə n=n
- 4620687 · **daech·s** /di:ks/ · root d=d ae=i: ch=k

### rule:oa-to-split

Rules: `oa-to-split`. The rule's pattern `(oa)([bcdklmnpstvz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 63 / 20000 (0.32%) | 74 / 20000 (0.37%) | – |

legacy:
- 4604053 · **clinoal** /kʰlɪˈnəʊl/ · root c=k l=l i=ɪ n=n oa=əʊ l=l
- 4604137 · **nuloan·s** /ˈnʊ.ləʊnz/ · root n=n u=ʊ l=l oa=əʊ n=n
- 4604204 · **boalserma** /ˈbəʊl.sɚˌmɑ/ · root b=b oa=əʊ l=l s=s er=ɚ m=m a=ɑ
- 4604258 · **cuterzmoad** /ˈkʰʌ.tʰɚʒˌməʊd/ · root c=k u=ʌ t=t er=ɚ z=ʒ m=m oa=əʊ d=d
- 4604648 · **spoantevucir·s** /ˈspəʊn.tɪ.və.sərz/ · root s=s p=p oa=əʊ n=n t=t e=ɛ v=v u=ə c=s i=ɪ r=r

trigram:
- 4604137 · **neuloan·s** /ˈnʊ.ləʊnz/ · root ne=n u=ʊ l=l oa=əʊ n=n
- 4604371 · **loat·ly** /ˈləʊt.li:/ · root l=l oa=əʊ t=t
- 4604394 · **concload·er** /ˈkʰɑnˌkʰləʊd.ɚ/ · root c=k o=ɑ n=n c=k l=l oa=əʊ d=d
- 4604415 · **coat** /kʰəʊt/ · root c=k oa=əʊ t=t
- 4604965 · **goat·est** /ˈgəʊt.ɪst/ · root g=g oa=əʊ t=t

### rule:ew-cluster-simplify

Rules: `ew-cluster-simplify`. The rule's pattern `ew(?=[bcdfghjklmnpqrstvwxyz]{2})` (syllable scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:ow-cluster-simplify

Rules: `ow-cluster-simplify`. The rule's pattern `(ow)(?=[bcdfghjklmnpqrstvwxyz]{2})` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 3 / 20000 (0.01%) | – |

trigram:
- 4612950 · **snowststine** /ˈsnəʊstˌstɪn/ · root s=s n=n ow=əʊ s=s t=t s=s t=t i=ɪ ne=n
- 4615997 · **slowch** /sləʊtʃ/ · root s=s l=l ow=əʊ ch=tʃ
- 4622308 · **arrowch·ed** /ˈæ.rəʊtʃt/ · root a=æ rr=r ow=əʊ ch=tʃ

### rule:ks-to-x

Rules: `ks-to-x`. The rule's pattern `(?<=[aeiouy]c|[aeiouyn])ks` (both scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 65 / 20000 (0.33%) | 133 / 20000 (0.67%) | – |

legacy:
- 4604562 · **donksat·s** /ˈdʌŋk.səts/ · root d=d o=ʌ n=ŋ k=k s=s a=ə t=t
- 4604580 · **stankspos·ing** /ˈstæŋk.spəʊz.ɪŋ/ · root s=s t=t a=æ nk=ŋ+k s=s p=p o=əʊ s=z
- 4605214 · **inksant** /ˈɪŋk.sənt/ · root i=ɪ nk=ŋ+k s=s a=ə n=n t=t
- 4605482 · **ranksinth** /ˈræŋk.sɪnθ/ · root r=r a=æ n=ŋ k=k s=s i=ɪ n=n th=θ
- 4605674 · **dieheaks·es** /ˈdaɪ.hɪks.ɪz/ · root d=d ie=aɪ h=h ea=ɛ k=k s=s

trigram:
- 4604421 · **rekshel** /ˈri:k.ʃəl/ · root r=r e=i: k=k sh=ʃ e=ə l=l
- 4604562 · **dunksit·s** /ˈdʌŋk.səts/ · root d=d u=ʌ n=ŋ k=k s=s i=ə t=t
- 4604580 · **stankspos·ing** /ˈstæŋk.spəʊz.ɪŋ/ · root s=s t=t a=æ n=ŋ k=k s=s p=p o=əʊ se=z
- 4604773 · **armpacksa** /ɑrmˈpæk.sə/ · root a=ɑ r=r m=m p=p a=æ ck=k s=s a=ə
- 4605057 · **peckshale** /pʰɛkˈʃeɪl/ · root p=p e=ɛ ck=k sh=ʃ a=eɪ le=l

### rule:cx-to-x

Rules: `cx-to-x`. The rule's pattern `cx` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:cst-to-xt

Rules: `cst-to-xt`. The rule's pattern `cs(?=t)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 6 / 20000 (0.03%) | – |

trigram:
- 4608295 · **alicstavel** /əˈlɪkˌstæ.vəl/ · root a=ə l=l i=ɪ c=k s=s t=t a=æ v=v e=ə l=l
- 4611263 · **chicsteesh** /ʃɪkˈsti:ʃ/ · root ch=ʃ i=ɪ c=k s=s t=t ee=i: sh=ʃ
- 4617934 · **recstis·es** /ˈrɛk.stəs.ɪz/ · root r=r e=ɛ c=k s=s t=t i=ə s=s
- 4620193 · **ticstiff** /ˈtʰɪk.stɪf/ · root t=t i=ɪ c=k s=s t=t i=ɪ ff=f
- 4622114 · **floortercstel·ed** /ˈflɔr.tɚk.stəld/ · root f=f l=l oo=ɔ r=r t=t er=ɚ c=k s=s t=t e=ə l=l

### rule:gz-to-x

Rules: `gz-to-x`. The rule's pattern `gz(?=[aeiouy])` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 8 / 20000 (0.04%) | 19 / 20000 (0.10%) | – |

legacy:
- 4604376 · **wegzan** /ˈwɛg.zən/ · root w=w e=ɛ g=g z=z a=ə n=n
- 4605544 · **stigzast** /ˈstɪg.zəst/ · root s=s t=t i=ɪ g=g z=z a=ə s=s t=t
- 4610084 · **avashoagzist** /əˌvæˈʃəʊg.zɪst/ · root a=ə v=v a=æ sh=ʃ oa=əʊ g=g z=z i=ɪ s=s t=t
- 4612597 · **tigzume·ly** /ˈtʰɪgˌzum.li:/ · root t=t i=ɪ g=g z=z ume=u+m
- 4619009 · **shogza** /ˈʃʌg.zə/ · root sh=ʃ o=ʌ g=g z=z a=ə

trigram:
- 4604111 · **etoggormigzeak** /ˈɛ.tɑˌgɔr.mɪg.zi:k/ · root e=ɛ t=t o=ɑ gg=g o=ɔ r=r m=m i=ɪ g=g z=z ea=i: k=k
- 4605526 · **nigzeson** /ˈnɪg.zɪ.zən/ · root n=n i=ɪ g=g z=z e=ɪ s=z o=ə n=n
- 4605544 · **stigzast** /ˈstɪg.zəst/ · root s=s t=t i=ɪ g=g z=z a=ə s=s t=t
- 4605854 · **hagzine** /ˈhægˌzaɪn/ · root h=h a=æ g=g z=z i=aɪ ne=n
- 4606763 · **panovedigzel** /ˈpʰæ.nʌ.və.dɪg.zəl/ · root p=p a=æ n=n o=ʌ v=v e=ə d=d i=ɪ g=g z=z e=ə l=l

### rule:sibilant-s-epenthesis

Rules: `sibilant-s-epenthesis`. The rule's pattern `((?:t?ch)|sh)s` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 3 / 20000 (0.01%) | – |

trigram:
- 4609562 · **peachsta** /ˈpʰi:tʃ.stə/ · root p=p ea=i: ch=tʃ s=s t=t a=ə
- 4613523 · **nachsay·s** /ˈnæk.seɪz/ · root n=n a=æ ch=k s=s ay=eɪ
- 4621681 · **nachsar** /ˈnækˌsɑr/ · root n=n a=æ ch=k s=s a=ɑ r=r

### rule:cw-before-u-to-kw

Rules: `cw-before-u-to-kw`. The rule's pattern `cw(?=u)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:cw-to-qu

Rules: `cw-to-qu`. The rule's pattern `cw(?!u)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 2 / 20000 (0.01%) | 0 / 20000 (0.00%) | – |

legacy:
- 4604162 · **lilaicwase** /lɪˈleɪ.kʰə.weɪs/ · root l=l i=ɪ l=l ai=eɪ c=k w=ə+w ase=eɪ+s
- 4612782 · **cwitesperve** /ˈsɪˌwɪ.tə.spɚv/ · root c=s w=ɪ+w i=ɪ t=t e=ə s=s p=p er=ɚ v=v e=∅

### rule:no-final-v

Rules: `no-final-v`. The rule's pattern `v$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 7 / 20000 (0.04%) | – |

trigram:
- 4605516 · **dev** /di:v/ · root d=d e=i: v=v
- 4610432 · **ev·s** /ɪvz/ · root e=ɪ v=v
- 4613308 · **deptav** /ˈdɪp.təv/ · root d=d e=ɪ p=p t=t a=ə v=v
- 4615803 · **pammipluv·s** /pəˈmɪ.pluvz/ · root p=p a=æ mm=m i=ɪ p=p l=l u=u v=v
- 4618254 · **dev·er** /ˈdɪv.ɚ/ · root d=d e=ɪ v=v

### rule:no-final-j

Rules: `no-final-j`. The rule's pattern `j$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 1 / 20000 (0.01%) | – |

trigram:
- 4617653 · **in·hajj·ed** /ˌɪnˈhædʒd/ · root h=h a=æ jj=dʒ

### rule:no-final-i

Rules: `no-final-i`. The rule's pattern `i$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 16 / 20000 (0.08%) | 115 / 20000 (0.57%) | – |

legacy:
- 4608012 · **feboi·s** /ˌfi:ˈbɔɪz/ · root f=f e=i: b=b oi=ɔɪ
- 4609208 · **benai** /ˈbɛˌneɪ/ · root b=b e=ɛ n=n ai=eɪ
- 4609800 · **groili·ing** /ˈgrɔɪ.laɪ.ɪŋ/ · root g=g r=r oi=ɔɪ l=l i=aɪ
- 4611117 · **vai·ed** /veɪd/ · root v=v ai=eɪ
- 4611569 · **mucloi** /ˈmʊˌkʰlɔɪ/ · root m=m u=ʊ c=k l=l oi=ɔɪ

trigram:
- 4604047 · **dumobi** /ˌdʌˈməʊ.bi:/ · root d=d u=ʌ m=m o=əʊ b=b i=i:
- 4604166 · **diminervili** /dɪˌmɪ.nɚˈvɪ.laɪ/ · root d=d i=ɪ m=m i=ɪ n=n er=ɚ v=v i=ɪ l=l i=aɪ
- 4604709 · **atchi** /æˈtʃaɪ/ · root a=æ tch=tʃ i=aɪ
- 4604785 · **skei** /skeɪ/ · root s=s k=k ei=eɪ
- 4604799 · **pertwhi** /ˈpʰɚˌtʰwaɪ/ · root p=p er=ɚ t=t wh=w i=aɪ

### rule:ngx-to-nks

Rules: `ngx-to-nks`. The rule's pattern `ngx` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:eng-to-ing

Rules: `eng-to-ing`. The rule's pattern `eng(?=s?$)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:ngk-to-nk

Rules: `ngk-to-nk`. The rule's pattern `ng([kc])` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:ckt-to-ct

Rules: `ckt-to-ct`. The rule's pattern `ckt` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 10 / 20000 (0.05%) | – |

trigram:
- 4605095 · **backt·s** /bækts/ · root b=b a=æ ck=k t=t
- 4605460 · **socktatwee** /ˈsɑk.teɪˌtʰwi:/ · root s=s o=ɑ ck=k t=t a=eɪ t=t w=w ee=i:
- 4605588 · **rocktaindin** /ˈrɑk.tʰeɪn.dən/ · root r=r o=ɑ ck=k t=t ai=eɪ n=n d=d i=ə n=n
- 4607028 · **racktootle** /ˈræk.tu.tʰəl/ · root r=r a=æ ck=k t=t oo=u t=t le=ə+l
- 4608951 · **whecktopen** /ˌwɛk.təˈpʰi:n/ · root wh=w e=ɛ ck=k t=t o=ə p=p e=i: n=n

### rule:iy-to-y

Rules: `iy-to-y`. The rule's pattern `iy` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 4 / 20000 (0.02%) | – |

trigram:
- 4604764 · **cideftaviyoman** /səˈdi:f.tʰeɪˌvɪ.jə.mæn/ · root c=s i=ə d=d e=i: f=f t=t a=eɪ v=v i=ɪ y=j o=ə m=m a=æ n=n
- 4606299 · **codergeoiy** /kʰəˈdɚʒˌwaɪ/ · root c=k o=ə d=d er=ɚ ge=ʒ oi=w y=aɪ
- 4613633 · **diyumicon** /ˈdɪˌju.mə.kʰəʊn/ · root d=d i=ɪ y=j u=u m=m i=ə c=k o=əʊ n=n
- 4619314 · **quiyard·ing** /ˈkʰi:.jɚd.ɪŋ/ · root qu=k i=i: y=j ar=ɚ d=d

### rule:uw-to-w

Rules: `uw-to-w`. The rule's pattern `uw` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### rule:iw-to-w

Rules: `iw-to-w`. The rule's pattern `iw` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 10 / 20000 (0.05%) | – |

trigram:
- 4609690 · **serversiweatoll** /sɚˈvɚʒˌwɛ.təʊl/ · root s=s er=ɚ v=v er=ɚ si=ʒ w=w ea=ɛ t=t o=əʊ ll=l
- 4610265 · **versiwoop** /ˈvɚʒˌwup/ · root v=v er=ɚ si=ʒ w=w oo=u p=p
- 4611014 · **eresciwer** /ˈɛ.ri:.ʃi:.wɚ/ · root e=ɛ r=r e=i: sc=ʃ i=i: w=w er=ɚ
- 4612741 · **dogiwoosha** /ˈdɑ.dʒɪ.wu.ʃə/ · root d=d o=ɑ g=dʒ i=ɪ w=w oo=u sh=ʃ a=ə
- 4614773 · **summoliwardit·ing** /ˈsʌ.məˌlɪ.wɔr.dət.ɪŋ/ · root s=s u=ʌ mm=m o=ə l=l i=ɪ w=w a=ɔ r=r d=d i=ə t=t

### kw:qu-share

Rules: `cw-to-qu`, `cw-before-u-to-kw`, `#486 slip 2`. Adjacent /k w/ in the root: share whose letters start with `qu` (`quack`), against `kw`, `cw`, `cqu`, `ckw`…

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 196 / 221 (88.7%) | 192 / 221 (86.9%) | – |

legacy:
- 4604071 · **quos·es** /ˈkʰwɔs.ɪz/ · root qu=k+w o=ɔ s=s
- 4604261 · **quelf** /kʰwɛlf/ · root qu=k+w e=ɛ l=l f=f
- 4604295 · **criqual** /ˈkʰrɪ.kʰwəl/ · root c=k r=r i=ɪ qu=k+w a=ə l=l
- 4604403 · **quequick** /kʰwi:ˈkʰwɪk/ · root qu=k+w e=i: qu=k+w i=ɪ ck=k
- 4604590 · **quidelan·ed** /ˈkʰwaɪd.lənd/ · root qu=k+w ide=aɪ+d l=l a=ə n=n

trigram:
- 4604213 · **ponquag·ed** /ˈpʰɑŋˌkʰwɑgd/ · root p=p o=ɑ n=ŋ q=k u=w a=ɑ g=g
- 4604261 · **quelf** /kʰwɛlf/ · root q=k u=w e=ɛ l=l f=f
- 4604295 · **crequal** /ˈkʰrɪ.kʰwəl/ · root c=k r=r e=ɪ q=k u=w a=ə l=l
- 4604403 · **quequic** /kʰwi:ˈkʰwɪk/ · root q=k u=w e=i: q=k u=w i=ɪ c=k
- 4604590 · **quidelain·ed** /ˈkʰwaɪd.lənd/ · root q=k u=w i=aɪ de=d l=l ai=ə n=n

### kw:kw-letters

Rules: `cw-before-u-to-kw`, `#486 slip 2`. Adjacent /k w/ written with the letters `kw` or `cw`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 18 / 221 (8.1%) | 18 / 221 (8.1%) | – |

legacy:
- 4605073 · **ikwuplef·ed** /əˈkʰwu.pʰli:vd/ · root i=ɪ kw=k+w u=u p=p l=l e=i: f=v e=∅
- 4607483 · **kwurza** /ˈkʰwɚʒ.ə/ · root kw=k+w ur=ɚ z=ʒ a=ə
- 4607668 · **egikwuzunecanic** /ˈɛ.dʒə.kwə.zu.nɪ.kə.nɪk/ · root e=ɛ g=dʒ i=ɪ kw=k+w u=ə z=z u=u n=n e=ɛ c=k a=ə n=n i=ɪ c=k
- 4609185 · **ankwidd·ing** /ˈæŋˌkʰwɪd.ɪŋ/ · root a=æ n=ŋ k=k w=w i=ɪ d=d
- 4610798 · **kwurk·er** /ˈkʰwɚk.ɚ/ · root kw=k+w ur=ɚ k=k

trigram:
- 4606224 · **goockwors·es** /ˈgu.kwɚz.ɪz/ · root g=g oo=u ck=k w=w or=ɚ s=z
- 4609330 · **evockworm·ed** /ɪˈvɑ.kʰwɚmd/ · root e=ɪ v=v o=ɑ ck=k w=w or=ɚ m=m
- 4609473 · **trockwarg·er** /ˈtʰrɑ.kwərdʒ.ɚ/ · root t=t r=r o=ɑ ck=k w=w a=ɑ r=r ge=dʒ
- 4610993 · **berrackworm** /ˈbɛ.rə.kwɚm/ · root b=b e=ɛ rr=r a=ə ck=k w=w or=ɚ m=m
- 4611302 · **weakweesody·ing** /ˈwi:.kwi:.sə.di:.ɪŋ/ · root w=w ea=i: k=k w=w ee=i: s=s o=ə d=d y=i:

### ks:x-share-root-final

Rules: `ks-to-x`, `cx-to-x`, `hardLetter:hard-c (rootFinal tails)`, `#510`. Root ends in coda /k s/: share written `x` (`box`), against `ks`, `cks`, `cs`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 8 / 85 (9.4%) | 46 / 85 (54.1%) | – |

legacy:
- 4609639 · **coundinx** /ˈkʰaʊn.dɪŋks/ · root c=k ou=aʊ n=n d=d i=ɪ n=ŋ x=k+s
- 4614221 · **tramanx·ed** /ˌtʰræˈmæŋkst/ · root t=t r=r a=æ m=m a=æ n=ŋ x=k+s
- 4616053 · **locloax** /ləˈkʰləʊks/ · root l=l o=ʌ c=k l=l oa=əʊ x=k+s
- 4616816 · **clanx·ing** /ˈkʰlæŋks.ɪŋ/ · root c=k l=l a=æ n=ŋ x=k+s
- 4617263 · **emowbex** /ɛˈməʊ.bəks/ · root e=ɛ m=m ow=əʊ b=b e=ə x=k+s

trigram:
- 4604218 · **mentalix·es** /ˈmɛn.tə.lɪks.əz/ · root m=m e=ɛ n=n t=t a=ə l=l i=ɪ x=k+s
- 4604438 · **hanjox·es** /ˈhænˌdʒɑks.ɪz/ · root h=h a=æ n=n j=dʒ o=ɑ x=k+s
- 4605558 · **esix** /ɪˈsɪks/ · root e=ɪ s=s i=ɪ x=k+s
- 4605674 · **dyehex·es** /ˈdaɪ.hɪks.ɪz/ · root d=d ye=aɪ h=h e=ɛ x=k+s
- 4605901 · **ox** /ɑks/ · root o=ɑ x=k+s

### ks:x-share-medial

Rules: `ks-to-x`, `cst-to-xt`. Adjacent /k s/ not at the root's end: share written with an `x`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 51 / 292 (17.5%) | 113 / 292 (38.7%) | – |

legacy:
- 4604070 · **wilxtick** /wəlkˈstɪk/ · root w=w i=ɪ l=l x=k+s t=t i=ɪ ck=k
- 4604189 · **rextin·ing** /ˈrɛk.stən.ɪŋ/ · root r=r e=ɛ x=k+s t=t i=ɪ n=n
- 4605205 · **pimmanxo·s** /pʰɪˈmæŋk.sɔz/ · root p=p i=ɪ mm=m a=æ n=ŋ+k x=ŋ+k+s o=ɔ
- 4605339 · **dinxpor** /ˈdɪŋk.spɔr/ · root d=d i=ɪ n=ŋ+k x=ŋ+k+s p=p o=ɔ r=r
- 4605461 · **wixtage** /ˈwɪk.stədʒ/ · root w=w i=ɪ x=k+s t=t a=ə ge=dʒ

trigram:
- 4604189 · **rexten·ing** /ˈrɛk.stən.ɪŋ/ · root r=r e=ɛ x=k+s t=t e=ɪ n=n
- 4604753 · **dillexpeck·ing** /ˈdɪ.lɪkˌspɛk.ɪŋ/ · root d=d i=ɪ ll=l e=ɪ x=k+s p=p e=ɛ ck=k
- 4605375 · **excemor** /ˈɛkˌsmɔr/ · root e=ɛ x=k ce=s m=m o=ɔ r=r
- 4605461 · **wixtage** /ˈwɪk.stədʒ/ · root w=w i=ɪ x=k+s t=t a=ə ge=dʒ
- 4605792 · **sexel** /ˈsɛk.səl/ · root s=s e=ɛ x=k+s e=ə l=l

### gz:x-share

Rules: `gz-to-x`. Adjacent /g z/ before a vowel: share written with an `x` (`exam`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 38 / 47 (80.9%) | 17 / 47 (36.2%) | – |

legacy:
- 4604111 · **etagormixeek** /ˈɛ.tɑˌgɔr.mɪg.zi:k/ · root e=ɛ t=t a=ɑ g=g o=ɔ r=r m=m i=ɪ x=g+z ee=i: k=k
- 4604790 · **cexick** /ˈsɛgˌzɪk/ · root c=s e=ɛ x=g+z i=ɪ ck=k
- 4605526 · **nixizan** /ˈnɪg.zɪ.zən/ · root n=n i=ɪ x=g+z i=ɪ z=z a=ə n=n
- 4605854 · **haxine** /ˈhægˌzaɪn/ · root h=h a=æ x=g+z ine=aɪ+n
- 4606600 · **bannuxam** /bəˈnʌg.zəm/ · root b=b a=ə nn=n u=ʌ x=g+z a=ə m=m

trigram:
- 4604790 · **cexic** /ˈsɛgˌzɪk/ · root c=s e=ɛ x=g+z i=ɪ c=k
- 4607106 · **dexord·al** /ˌdɪgˈzɔrd.əl/ · root d=d e=ɪ x=g+z o=ɔ r=r d=d
- 4607826 · **pahxhips·ment** /ˈpʰægˌzɪps.mənt/ · root p=p ah=æ x=g h=z i=ɪ p=p s=s
- 4608547 · **wolrexens·es** /ˈwʊl.rɪg.zɛnz.ɪz/ · root w=w o=ʊ l=l r=r e=ɪ x=g+z e=ɛ n=n s=z
- 4608737 · **exhin** /ˈɪg.zən/ · root e=ɪ x=g h=z i=ə n=n

### ng:ink-share

Rules: `ngk-to-nk`, `ngx-to-nks`, `nc-to-nk`. Adjacent /ŋ k/: share written `nk` or `nc` (`think`, `uncle`), against `ngk`, `ngc`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 194 / 215 (90.2%) | 197 / 215 (91.6%) | – |

legacy:
- 4604156 · **uchusitank·er** /ˈʊ.tʃu.sə.tæŋk.ɚ/ · root u=ʊ ch=tʃ u=u s=s i=ə t=t a=æ n=ŋ k=k
- 4604213 · **pankwogg·ed** /ˈpʰɑŋˌkʰwɑgd/ · root p=p a=ɑ nk=ŋ+k w=w o=ɑ g=g
- 4604221 · **dinkout·s** /ˈdɪŋ.kʰaʊts/ · root d=d i=ɪ n=ŋ k=k ou=aʊ t=t
- 4604248 · **berank·s** /ˌbɛˈræŋks/ · root b=b e=ɛ r=r a=æ n=ŋ k=k
- 4604373 · **stankindorho·er** /ˈstæŋ.kʰən.dɚ.hɔ.ɚ/ · root s=s t=t a=æ n=ŋ k=k i=ə n=n d=d or=ɚ h=h o=ɔ

trigram:
- 4604156 · **oochucitank·er** /ˈʊ.tʃu.sə.tæŋk.ɚ/ · root oo=ʊ ch=tʃ u=u c=s i=ə t=t a=æ n=ŋ k=k
- 4604213 · **ponquag·ed** /ˈpʰɑŋˌkʰwɑgd/ · root p=p o=ɑ n=ŋ q=k u=w a=ɑ g=g
- 4604221 · **dincout·s** /ˈdɪŋ.kʰaʊts/ · root d=d i=ɪ n=ŋ c=k ou=aʊ t=t
- 4604248 · **berrank·s** /ˌbɛˈræŋks/ · root b=b e=ɛ rr=r a=æ n=ŋ k=k
- 4604373 · **stanconderhaw·er** /ˈstæŋ.kʰən.dɚ.hɔ.ɚ/ · root s=s t=t a=æ n=ŋ c=k o=ə n=n d=d er=ɚ h=h aw=ɔ

## Silent e

### silent-e:split-share

Rules: `silentE:swap`, `silentE:marker`, `magic-e`, `magic-e-ie-ue`, `oa-to-split`, `ae-before-e-coda`, `ie-ue-before-e-coda`. Root-final syllable with a long vowel /eɪ aɪ i: əʊ u/ and one coda consonant: share whose root ends in the split shape (one vowel letter, consonant letters, final e: `make`, `time`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 2595 / 4256 (60.97%) | 2125 / 4256 (49.93%) | – |

legacy:
- 4604003 · **spole** /spəʊl/ · root s=s p=p ole=əʊ+l
- 4604007 · **un·hise** /ˌʌnˈhaɪz/ · root h=h ise=aɪ+z
- 4604018 · **futhatone** /fəˈðɑˌtʰəʊn/ · root f=f u=ʌ th=ð a=ɑ t=t one=əʊ+n
- 4604027 · **rohose** /ˈrɑ.həʊz/ · root r=r o=ɑ h=h ose=əʊ+z
- 4604028 · **ifib·ing** /ɪˈfaɪb.ɪŋ/ · root i=ɪ f=f i=aɪ b=b e=∅

trigram:
- 4604007 · **un·hize** /ˌʌnˈhaɪz/ · root h=h i=aɪ ze=z
- 4604015 · **un·plon·ing** /ˌʌnˈpʰləʊn.ɪŋ/ · root p=p l=l o=əʊ ne=n
- 4604018 · **futhotone** /fəˈðɑˌtʰəʊn/ · root f=f u=ʌ th=ð o=ɑ t=t o=əʊ ne=n
- 4604027 · **rehose** /ˈrɑ.həʊz/ · root r=r e=ɑ h=h o=əʊ se=z
- 4604030 · **stat·ed** /ˈsteɪt.ɪd/ · root s=s t=t a=eɪ te=t

### silent-e:closed-e-digraph

Rules: `magic-e`, `magic-e-ie-ue`, `ae-unsplit-to-ai`. Same syllables: share whose vowel is an e-digraph left before the coda (`tiem`, `baek`, `toek`), the shape magic-e splits.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 46 / 4256 (1.08%) | 145 / 4256 (3.41%) | – |

legacy:
- 4604032 · **sothiek** /ˌsʌtˈhi:k/ · root s=s o=ʌ t=t h=h ie=i: k=k
- 4604752 · **soltief·ing** /ˈsɔl.tʰi:f.ɪŋ/ · root s=s o=ɔ l=l t=t ie=i: f=f
- 4604815 · **hikiek·s** /ˈhɪ.ki:ks/ · root h=h i=ɪ k=k ie=i: k=k
- 4605429 · **ririviek** /ˈrɪ.rɪ.vi:k/ · root r=r i=ɪ r=r i=ɪ v=v ie=i: k=k
- 4606278 · **ridiek** /ˈrɪ.di:k/ · root r=r i=ɪ d=d ie=i: k=k

trigram:
- 4604024 · **geescrindies** /gi:ˈskrɪnˌdi:z/ · root g=g ee=i: s=s c=k r=r i=ɪ n=n d=d ie=i: s=z
- 4604271 · **truell·ed** /tʰruld/ · root t=t r=r ue=u ll=l
- 4604427 · **geried·ory** /ˌdʒɛˈri:d.ɔr.i:/ · root g=dʒ e=ɛ r=r ie=i: d=d
- 4604720 · **suggoed·s** /ˈsʌˌdʒəʊdz/ · root s=s u=ʌ gg=dʒ oe=əʊ d=d
- 4604750 · **oricaries·ly** /ˈɔ.rə.kɪ.ri:z.li:/ · root o=ɔ r=r i=ə c=k a=ɛ r=r ie=i: s=z

### silent-e:after-cluster-long

Rules: `silentE codaLimit`. Root-final syllable with a long vowel and two or more coda sounds: share written as a split across the cluster (one vowel letter, two or more consonant letters, final e: `snunde`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 77 / 845 (9.1%) | 85 / 845 (10.1%) | – |

legacy:
- 4604543 · **in·nange** /ˌɪnˈneɪndʒ/ · root n=n a=eɪ n=n ge=dʒ
- 4605002 · **kistang·ed** /ˈkʰɪ.steɪndʒd/ · root k=k i=ɪ s=s t=t a=eɪ n=n ge=dʒ
- 4605151 · **henast·ity** /hɪˈneɪst.ɪ.ti:/ · root h=h e=ɛ n=n a=eɪ s=s t=t e=∅
- 4605389 · **lang·ize** /ˈleɪndʒ.aɪz/ · root l=l a=eɪ n=n ge=dʒ
- 4605405 · **dis·nang·es** /ˌdɪsˈneɪndʒ.əz/ · root n=n a=eɪ n=n ge=dʒ

trigram:
- 4604302 · **isonc·er** /ɪˈzəʊns.ɚ/ · root i=ɪ s=z o=əʊ n=n ce=s
- 4604543 · **in·knange** /ˌɪnˈneɪndʒ/ · root kn=n a=eɪ n=n ge=dʒ
- 4604804 · **oedast·ing** /ɪˈdeɪst.ɪŋ/ · root oe=ɛ d=d a=eɪ s=s te=t
- 4604925 · **enenychang·ed** /ˈɛˌnɛ.naɪ.kʰeɪndʒd/ · root e=ɛ n=n e=ɛ n=n y=aɪ ch=k a=eɪ n=n ge=dʒ
- 4605002 · **chistang·ed** /ˈkʰɪ.steɪndʒd/ · root ch=k i=ɪ s=s t=t a=eɪ n=n ge=dʒ

### silent-e:final-v

Rules: `silentE:append (v)`, `no-final-v`. Root ends in the letter v.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 7 / 20000 (0.04%) | – |

trigram:
- 4605516 · **dev** /di:v/ · root d=d e=i: v=v
- 4610432 · **ev·s** /ɪvz/ · root e=ɪ v=v
- 4613308 · **deptav** /ˈdɪp.təv/ · root d=d e=ɪ p=p t=t a=ə v=v
- 4615803 · **pammipluv·s** /pəˈmɪ.pluvz/ · root p=p a=æ mm=m i=ɪ p=p l=l u=u v=v
- 4618254 · **dev·er** /ˈdɪv.ɚ/ · root d=d e=ɪ v=v

### silent-e:final-j

Rules: `no-final-j`. Root ends in the letter j.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 1 / 20000 (0.01%) | – |

trigram:
- 4617653 · **in·hajj·ed** /ˌɪnˈhædʒd/ · root h=h a=æ jj=dʒ

### silent-e:hard-g-e

Rules: `silentE:marker`, `#535`. Root's last sound is /g/ and the root ends in `ge` (`smoge`), which reads /dʒ/.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 7 / 20000 (0.04%) | 0 / 20000 (0.00%) | – |

legacy:
- 4606131 · **out·peg·ing** /ˈaʊtˌpʰi:g.ɪŋ/ · root p=p e=i: g=g e=∅
- 4607991 · **duhauge** /ˌduˈhɑg/ · root d=d u=u h=h a=ɑ uge=ɑ+g
- 4610386 · **praplijuzege·ness** /ˈpʰræ.pləˌdʒu.zi:g.nəs/ · root p=p r=r a=æ p=p l=l i=ə j=dʒ u=u z=z e=i: g=g e=∅
- 4615601 · **abortege** /ˈæ.bɚ.tʰi:g/ · root a=æ b=b or=ɚ t=t e=i: g=g e=∅
- 4615654 · **balutertug·ing** /ˈbæ.lu.tʰɚ.tʰug.ɪŋ/ · root b=b a=æ l=l u=u t=t er=ɚ t=t u=u g=g e=∅

## Hard letters and letter contexts

### hard-c:inside-root

Rules: `hardLetter:hard-c (soft-letter)`, `ae-hard-c-to-k`, `ie-ue-hard-c-to-k`. Inside the root, a letter group ending in c (not ck) spells /k/ and the next letter is e, i or y (`farcew`). Letters the join drops do not count.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 14 / 20000 (0.07%) | – |

trigram:
- 4604815 · **hicceek·s** /ˈhɪ.ki:ks/ · root h=h i=ɪ cc=k ee=i: k=k
- 4605888 · **paccend** /ˈpʰæ.kʰɪnd/ · root p=p a=æ cc=k e=ɛ n=n d=d
- 4606581 · **omeycedanolit** /ˈɔ.mi:.ki:.də.nəʊ.lɪt/ · root o=ɔ m=m ey=i: c=k e=i: d=d a=ə n=n o=əʊ l=l i=ɪ t=t
- 4606918 · **dis·secess·ed** /ˌdɪsˈsɛˌkʰɛst/ · root s=s e=ɛ c=k e=ɛ ss=s
- 4607176 · **accifike** /əˈkʰi:ˌfaɪk/ · root a=æ cc=k i=i: f=f i=aɪ ke=k

### hard-c:at-join

Rules: `hardLetter:hard-c (sees the suffix)`, `hard-c-to-ck`, `unstressed-ic-to-ick`. After the join, the root ends in a c that spells /k/ and the suffix starts with e, i or y (`miereaced`). `-ity` roots whose /k/ becomes /s/ are left out.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 9945 (0.00%) | 23 / 9945 (0.23%) | – |

trigram:
- 4604903 · **kitterc·ed** /ˈkʰɪ.tʰɚkt/ · root k=k i=ɪ tt=t er=ɚ c=k
- 4606135 · **aurferic·ism** /ˈɔr.fɪ.rɪk.ɪz.əm/ · root au=ɔ r=r f=f e=ɪ r=r i=ɪ c=k
- 4607876 · **doubtoterdic·er** /ˈdaʊˌtʰɔ.tʰɚ.di:k.ɚ/ · root d=d oub=aʊ t=t o=ɔ t=t er=ɚ d=d i=i: c=k
- 4609634 · **sallyc·ed** /ˈsæˌli:kt/ · root s=s a=æ ll=l y=i: c=k
- 4609956 · **vicic·ed** /ˈvɪ.saɪkt/ · root v=v i=ɪ c=s i=aɪ c=k

### hard-c:root-final-c

Rules: `hardLetter:hard-c (rootFinal)`. The rule's own test: the root ends in c, cs or cse where the c spells /k/; not -ic/-ac (single i or a for a short vowel or /ə/ before it), and not before a suffix starting t, a, o or u (`molstisc`, `bac`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 1 / 20000 (0.01%) | 85 / 20000 (0.42%) | – |

legacy:
- 4608361 · **dideepos·ity** /ˌdɪˌdi:ˈpʰɔs.ɪ.ti:/ · root d=d i=ɪ d=d ee=i: p=p o=ɔ c=k

trigram:
- 4604484 · **revoinsec** /rɪˈvɔɪn.sək/ · root r=r e=ɪ v=v oi=ɔɪ n=n s=s e=ə c=k
- 4604592 · **lanc·s** /læŋks/ · root l=l a=æ n=ŋ c=k
- 4604903 · **kitterc·ed** /ˈkʰɪ.tʰɚkt/ · root k=k i=ɪ tt=t er=ɚ c=k
- 4604956 · **beenvoc** /ˈbi:n.vək/ · root b=b ee=i: n=n v=v o=ə c=k
- 4605176 · **fidavec** /fəˈdeɪˌvɛk/ · root f=f i=ə d=d a=eɪ v=v e=ɛ c=k

### hard-c:ck-not-after-short

Rules: `hardLetter:hard-c (onlyAfterShortVowel)`. A `ck` group for /k/ that does not follow a single short-vowel letter (`yarck`, `eack`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 5 / 20000 (0.03%) | – |

trigram:
- 4606224 · **goockwors·es** /ˈgu.kwɚz.ɪz/ · root g=g oo=u ck=k w=w or=ɚ s=z
- 4608247 · **exceckmer·ed** /ˌɪkˈsɛk.mɪrd/ · root e=ɪ x=k+s ce=ɛ ck=k m=m e=ɪ re=r
- 4608601 · **colockness·er** /ˈkɚk.nəs.ɚ/ · root c=k olo=ɚ ck=k n=n e=ə ss=s
- 4611319 · **cocucklind** /ˈkʰəʊ.ku.klaɪnd/ · root c=k o=əʊ c=k u=u ck=k l=l i=aɪ n=n d=d
- 4621243 · **toyuckronix·ing** /ˈtʰɔɪ.jəˌkʰrəʊ.nɪks.ɪŋ/ · root t=t oy=ɔɪ u=j+ə ck=k r=r o=əʊ n=n i=ɪ x=k+s

### soft-c:before-a-o-u

Rules: `letterContext:soft-c`, `drop-silent-e (ce before -able)`. A `c` or `sc` group for /s/ followed by a, o or u, in the root or by the suffix's first letter (`canc·able`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 10 / 20000 (0.05%) | – |

trigram:
- 4606618 · **adermica** /əˈdɚ.mi:.sə/ · root a=ə d=d er=ɚ m=m i=i: c=s a=ə
- 4607107 · **kailprescut** /kʰaɪlˈpʰrɪs.jət/ · root k=k ai=aɪ l=l p=p r=r e=ɪ sc=s u=j+ə t=t
- 4608214 · **boscare** /bɔˈsɛr/ · root b=b o=ɔ sc=s a=ɛ re=r
- 4612320 · **firmantrica** /ˈfɚ.mənˌtʰrɪ.sə/ · root f=f ir=ɚ m=m a=ə n=n t=t r=r i=ɪ c=s a=ə
- 4612378 · **re·suscul·er** /ˌrɪˈsʌs.jul.ɚ/ · root s=s u=ʌ sc=s u=j+u le=l

### hard-c-onset:k-before-ei-er

Rules: `letterContext:hard-c-onset`. Onset /k/ before /eɪ/ or /ɚ/ whose vowel is written with a, o or u: share spelled `k` rather than `c` (`kader` against `cader`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 0 / 326 (0.0%) | 36 / 309 (11.7%) | – |

trigram:
- 4604470 · **saunikard·ory** /ˌsɔˌnaɪˈkʰɚd.ɔr.i:/ · root s=s au=ɔ n=n i=aɪ k=k ar=ɚ d=d
- 4605043 · **clorkate** /ˈkʰlɔrˌkʰeɪt/ · root c=k l=l o=ɔ r=r k=k a=eɪ te=t
- 4605992 · **oohnnkay** /ˈunˌkeɪ/ · root ooh=u nn=n k=k ay=eɪ
- 4606882 · **wikay** /wəˈkʰeɪ/ · root w=w i=ɪ k=k ay=eɪ
- 4607815 · **kagrilljin·ing** /kʰeɪˈgrɪl.dʒən.ɪŋ/ · root k=k a=eɪ g=g r=r i=ɪ ll=l j=dʒ i=ɪ n=n

### hard-g:g-before-e-i-y

Rules: `orthographicRepair:hard-g-silent-u`. A `g` group for /g/ followed by e, i or y inside the root (`gerk` for /gɚk/). English has these (`get`, `give`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 201 / 20000 (1.00%) | 128 / 20000 (0.64%) | – |

legacy:
- 4604024 · **gescrindeas** /gi:ˈskrɪnˌdi:z/ · root g=g e=i: s=s c=k r=r i=ɪ n=n d=d ea=i: s=z
- 4604078 · **gewtorthet** /ˈgu.tʰɚ.ðət/ · root g=g ew=u t=t or=ɚ th=ð e=ə t=t
- 4604107 · **murgerncett·ing** /mɚˈgɚnˌsɛt.ɪŋ/ · root m=m ur=ɚ g=g er=ɚ n=n c=s e=ɛ t=t
- 4604171 · **monucergurngis·es** /ˈmɑ.nə.sɚ.gɚn.gɪs.ɪz/ · root m=m o=ɑ n=n u=ə c=s er=ɚ g=g ur=ɚ n=n g=g i=ɪ s=s
- 4604293 · **un·mageant·er** /ˌʌnˌmɑˈgɛnt.ɚ/ · root m=m a=ɑ g=g ea=ɛ n=n t=t

trigram:
- 4604024 · **geescrindies** /gi:ˈskrɪnˌdi:z/ · root g=g ee=i: s=s c=k r=r i=ɪ n=n d=d ie=i: s=z
- 4604065 · **frangen** /ˈfræŋ.gən/ · root f=f r=r a=æ n=ŋ g=g e=ə n=n
- 4604107 · **murgernsett·ing** /mɚˈgɚnˌsɛt.ɪŋ/ · root m=m ur=ɚ g=g er=ɚ n=n s=s e=ɛ tte=t
- 4604171 · **monnoisseurgernguis·es** /ˈmɑ.nə.sɚ.gɚn.gɪs.ɪz/ · root m=m o=ɑ nn=n oi=ə sse=s ur=ɚ g=g er=ɚ n=n gu=g i=ɪ s=s
- 4604293 · **un·mogent·er** /ˌʌnˌmɑˈgɛnt.ɚ/ · root m=m o=ɑ g=g e=ɛ n=n t=t

### hard-g:u-after-ng

Rules: `orthographicRepair:hard-g-silent-u`, `#550`. A `u` that spells no sound right after an `ng` group for /ŋ/ (`hanguive`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 82 / 20000 (0.41%) | 2 / 20000 (0.01%) | – |

legacy:
- 4604813 · **onguer** /ˈʌŋ.ɛr/ · root o=ʌ ng=ŋ u=∅ e=ɛ r=r
- 4605554 · **dingueson·ing** /ˈdɪŋ.ɛ.sən.ɪŋ/ · root d=d i=ɪ ng=ŋ u=∅ e=ɛ s=s o=ə n=n
- 4605759 · **angueeld·ly** /ˈæŋ.i:ld.li:/ · root a=æ ng=ŋ u=∅ ee=i: l=l d=d
- 4606021 · **pinguy·s** /ˈpʰɪŋ.i:z/ · root p=p i=ɪ ng=ŋ u=∅ y=i:
- 4606162 · **rasubevanguer·s** /ˈræ.səˌbi:.vəŋ.ɚz/ · root r=r a=æ s=s u=ə b=b e=i: v=v a=æ ng=ŋ u=∅ er=ɚ

trigram:
- 4606191 · **dingunk** /ˈdɪŋˌgɪŋk/ · root d=d i=ɪ ng=ŋ u=g+ɪ n=ŋ k=k
- 4609376 · **tunguy·ing** /tʰəŋˈaɪ.ɪŋ/ · root t=t u=ə ng=ŋ uy=aɪ

### soft-g:before-a-o-u

Rules: `(none today)`, `#504`. A `g` group for /dʒ/ or /ʒ/ followed by a, o or u in the root (`gack` for /dʒæk/).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 30 / 20000 (0.15%) | 17 / 20000 (0.09%) | – |

legacy:
- 4606204 · **brugoid·ing** /ˈbrʌˌdʒɔɪd.ɪŋ/ · root b=b r=r u=ʌ g=dʒ oi=ɔɪ d=d
- 4606439 · **wigoid·ing** /ˈwɪˌdʒɔɪd.ɪŋ/ · root w=w i=ɪ g=dʒ oi=ɔɪ d=d
- 4607150 · **gand** /dʒænd/ · root g=dʒ a=æ n=n d=d
- 4607528 · **hubgame·ly** /ˈhʌb.dʒeɪm.li:/ · root h=h u=ʌ b=b g=dʒ ame=eɪ+m
- 4608084 · **cagale** /kəˈdʒeɪl/ · root c=k a=ə g=dʒ ale=eɪ+l

trigram:
- 4606445 · **surgate·s** /ˈsɚˌdʒeɪts/ · root s=s ur=ɚ g=dʒ a=eɪ te=t
- 4606614 · **clago·ing** /ˈkʰlæˌdʒəʊ.ɪŋ/ · root c=k l=l a=æ g=dʒ o=əʊ
- 4607105 · **fabagathok·ing** /fæˈbɑʒˌæ.ðəʊk.ɪŋ/ · root f=f a=æ b=b a=ɑ g=ʒ a=æ th=ð o=əʊ ke=k
- 4607471 · **rootoregahoob** /ˈru.tʰɚʒ.ə.hub/ · root r=r oo=u t=t ore=ɚ g=ʒ a=ə h=h oo=u b=b
- 4610835 · **whirgoy** /wɚˈdʒɔɪ/ · root wh=w ir=ɚ g=dʒ oy=ɔɪ

## Doubling

### doubling:final-fslzk

Rules: `selection doubling (finalDoublingOnly)`, `hardLetter:hard-c (ck)`. One-syllable root, short vowel /æ ɛ ɪ ʌ ʊ ɑ ɔ/, one coda sound /f s l z k/: share written doubled (`ff ss ll zz ck`: `staff`, `kiss`, `bell`, `back`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 438 / 544 (80.5%) | 287 / 547 (52.5%) | – |

legacy:
- 4604013 · **sick·s** /sɪks/ · root s=s i=ɪ ck=k
- 4604039 · **thrick·s** /θrɪks/ · root th=θ r=r i=ɪ ck=k
- 4604049 · **fick·ing** /ˈfɪk.ɪŋ/ · root f=f i=ɪ ck=k
- 4604118 · **hoff·ed** /hʌft/ · root h=h o=ʌ ff=f
- 4604131 · **lock·ed** /lɑkt/ · root l=l o=ɑ ck=k

trigram:
- 4604013 · **sick·s** /sɪks/ · root s=s i=ɪ ck=k
- 4604038 · **prock** /pʰrɑk/ · root p=p r=r o=ɑ ck=k
- 4604071 · **cross·es** /ˈkʰwɔs.ɪz/ · root c=k r=w o=ɔ ss=s
- 4604118 · **huff·ed** /hʌft/ · root h=h u=ʌ ff=f
- 4604131 · **lock·ed** /lɑkt/ · root l=l o=ɑ ck=k

### doubling:medial-onset

Rules: `selection doubling`, `medialOnsetDoubling`, `#517`. Inside the root, after a stressed open syllable with /æ ɛ ɪ ʌ/ written with one vowel letter, a single onset /b d f g l m n p s t/: share doubled (`letter`, `happy`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 342 / 2504 (13.66%) | 649 / 2505 (25.91%) | – |

legacy:
- 4604036 · **iffimarowfer·s** /ˈɪˌfɪ.mɑ.rəʊ.fɛrz/ · root i=ɪ ff=f i=ɪ m=m a=ɑ r=r ow=əʊ f=f e=ɛ r=r
- 4604045 · **spelliv·ed** /ˈspɛ.lɪvd/ · root s=s p=p e=ɛ ll=l i=ɪ ve=v
- 4604089 · **laffac·s** /ˈlæˌfæks/ · root l=l a=æ ff=f a=æ c=k
- 4604125 · **ittikish** /ˌɪˈtʰɪ.kɪʃ/ · root i=ɪ tt=t i=ɪ k=k i=ɪ sh=ʃ
- 4604159 · **meentammas** /mi:nˈtʰæ.məs/ · root m=m ee=i: n=n t=t a=æ mm=m a=ə s=s

trigram:
- 4604036 · **effimarofare·s** /ˈɪˌfɪ.mɑ.rəʊ.fɛrz/ · root e=ɪ ff=f i=ɪ m=m a=ɑ r=r o=əʊ f=f a=ɛ re=r
- 4604062 · **sussay** /ˈsʌˌseɪ/ · root s=s u=ʌ ss=s ay=eɪ
- 4604075 · **ballish·ed** /ˈbæ.lɪʃt/ · root b=b a=æ ll=l i=ɪ sh=ʃ
- 4604124 · **immersophild** /ˈɪ.mɚ.sə.fɪld/ · root i=ɪ mm=m er=ɚ s=s o=ə ph=f i=ɪ l=l d=d
- 4604167 · **gabber** /ˈgæ.bɚ/ · root g=g a=æ bb=b er=ɚ

### doubling:medial-closure

Rules: `medialClosureSpelling`. Same sites with /k tʃ dʒ/: share written `ck`, `tch` or `dg(e)` (`jacket`, `kitchen`, `budget`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 74 / 452 (16.4%) | 117 / 459 (25.5%) | – |

legacy:
- 4604004 · **rhickert·ing** /ˈrɪ.kɚt.ɪŋ/ · root rh=r i=ɪ ck=k er=ɚ t=t
- 4604168 · **tridgest·ed** /ˈtʰrɪ.dʒɪst.ɪd/ · root t=t r=r i=ɪ dg=dʒ e=ɛ s=s t=t
- 4604684 · **eckeal** /ˌɛˈkʰɛl/ · root e=ɛ ck=k ea=ɛ l=l
- 4604881 · **cickob** /ˈsɪˌkʰʌb/ · root c=s i=ɪ ck=k o=ʌ b=b
- 4604919 · **tovetchen** /ˈtʰʌˌvɛ.tʃən/ · root t=t o=ʌ v=v e=ɛ tch=tʃ e=ə n=n

trigram:
- 4604020 · **atchehazattle** /ˈæ.tʃə.hə.zæ.tʰəl/ · root a=æ tch=tʃ e=ə h=h a=ə z=z a=æ tt=t le=ə+l
- 4604076 · **pucki·es** /ˈpʰʌ.ki:z/ · root p=p u=ʌ ck=k y=i:
- 4604125 · **itickish** /ˌɪˈtʰɪ.kɪʃ/ · root i=ɪ t=t i=ɪ ck=k i=ɪ sh=ʃ
- 4604146 · **brackle** /ˈbræ.kəl/ · root b=b r=r a=æ ck=k le=ə+l
- 4604211 · **catchik·ed** /ˈkʰæ.tʃɪkt/ · root c=k a=æ tch=tʃ i=ɪ k=k

### doubling:after-vowel-group

Rules: `doubling: neverDoubleAfter ea, nucleus-ends-consonant-letter`. A doubled consonant group (`tt`, `ss`, `ck`, …) right after a vowel group of two or more letters (`headd`, `fairr`, `burrn`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 44 / 20000 (0.22%) | – |

trigram:
- 4604078 · **ghoutterthet** /ˈgu.tʰɚ.ðət/ · root gh=g ou=u tt=t er=ɚ th=ð e=ə t=t
- 4604271 · **truell·ed** /tʰruld/ · root t=t r=r ue=u ll=l
- 4604684 · **excell** /ˌɛˈkʰɛl/ · root e=ɛ x=k ce=ɛ ll=l
- 4605435 · **senaissary** /ˈsɛ.nəˌsɛ.ri:/ · root s=s e=ɛ n=n ai=ə ss=s a=ɛ r=r y=i:
- 4605992 · **oohnnkay** /ˈunˌkeɪ/ · root ooh=u nn=n k=k ay=eɪ

### doubling:two-or-more

Rules: `doubling maxPerWord 1`. Root has two or more doubled consonant groups (`ll`, `ss`, `ck`, `tt`, …): `committee`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 14 / 20000 (0.07%) | 134 / 20000 (0.67%) | – |

legacy:
- 4604439 · **allidg·ing** /ˈæ.lɪdʒ.ɪŋ/ · root a=æ ll=l i=ɪ dge=dʒ
- 4604576 · **essodg·ing** /ˈɛ.sədʒ.ɪŋ/ · root e=ɛ ss=s o=ə dge=dʒ
- 4605394 · **dissidge** /ˈdɪˌsɪdʒ/ · root d=d i=ɪ ss=s i=ɪ dge=dʒ
- 4611567 · **meddadge** /ˈmɛ.dədʒ/ · root m=m e=ɛ dd=d a=ə dge=dʒ
- 4613421 · **innadg·es** /ˈɪ.nədʒ.ɪz/ · root i=ɪ nn=n a=ə dge=dʒ

trigram:
- 4604020 · **atchehazattle** /ˈæ.tʃə.hə.zæ.tʰəl/ · root a=æ tch=tʃ e=ə h=h a=ə z=z a=æ tt=t le=ə+l
- 4604073 · **lupollanatter** /ˌlu.pʰɑˈleɪ.næ.tɚ/ · root l=l u=u p=p o=ɑ ll=l a=eɪ n=n a=æ tt=t er=ɚ
- 4604330 · **pizzergubass** /pʰɪˈzɚ.gə.bəs/ · root p=p i=ɪ zz=z er=ɚ g=g u=ʌ b=b a=ə ss=s
- 4604457 · **hennkick** /ˈhɛn.kʰɪk/ · root h=h e=ɛ nn=n k=k i=ɪ ck=k
- 4604564 · **hyssonnay·ly** /ˈhɪ.sə.neɪ.li:/ · root h=h y=ɪ ss=s o=ə nn=n ay=eɪ

### doubling:final-bdg

Rules: `doubling neverDoubleFinal b d g`. Root ends in `bb`, `dd` or `gg`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 4 / 20000 (0.02%) | – |

trigram:
- 4608960 · **pudd·s** /pʰʊdz/ · root p=p u=ʊ dd=d
- 4613271 · **anshodd·s** /ˈæn.ʃədz/ · root a=æ n=n sh=ʃ o=ɑ dd=d
- 4618615 · **ipshodd** /ˌɪpˈʃɑd/ · root i=ɪ p=p sh=ʃ o=ɑ dd=d
- 4622689 · **puntodd·s** /ˈpʰʌn.tʰədz/ · root p=p u=ʌ n=n t=t o=ɑ dd=d

### doubling:before-consonant

Rules: `doubling coda-before-consonant guard`. A doubled consonant letter pair followed by another consonant letter inside the root (`nnt`, `lld`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 2 / 20000 (0.01%) | 238 / 20000 (1.19%) | – |

legacy:
- 4605611 · **tisswovepusy** /tʰɪʃˈwɑˌvi:.pə.si:/ · root t=t i=ɪ ss=ʃ w=ʃ+w o=ɑ v=v e=i: p=p u=ʌ s=s y=i:
- 4614773 · **sumillwordat·ing** /ˈsʌ.məˌlɪ.wɔr.dət.ɪŋ/ · root s=s u=ʌ m=m i=ə ll=l w=ɪ+w o=ɔ r=r d=d a=ə t=t

trigram:
- 4604008 · **scollyficeson** /ˌskɑ.li:.fəˈsɪ.zən/ · root s=s c=k o=ɑ ll=l y=i: f=f i=ə c=s e=ɪ s=z o=ə n=n
- 4604020 · **atchehazattle** /ˈæ.tʃə.hə.zæ.tʰəl/ · root a=æ tch=tʃ e=ə h=h a=ə z=z a=æ tt=t le=ə+l
- 4604274 · **chrubbreven·s** /ˈkʰrʌ.bri:.vənz/ · root ch=k r=r u=ʌ bb=b r=r e=i: v=v e=ə n=n
- 4604385 · **diffle** /ˈdɪ.fəl/ · root d=d i=ɪ ff=f le=ə+l
- 4604424 · **inobbled** /ˌaɪˈnɑ.bəld/ · root i=aɪ n=n o=ɑ bb=b le=ə+l d=d

## Spelling budgets

### budget:vowel-run-root

Rules: `maxVowelLetters 2`, `spellingBudget:respell`. Three or more vowel letters in a row in the root (a e i o u; y not counted).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 27 / 20000 (0.14%) | 143 / 20000 (0.71%) | – |

legacy:
- 4604791 · **gigeait** /ˈgɪʒˌeɪt/ · root g=g i=ɪ ge=ʒ ai=eɪ t=t
- 4605476 · **queas·ing** /ˈkʰwɛs.ɪŋ/ · root qu=k+w ea=ɛ s=s
- 4605759 · **angueeld·ly** /ˈæŋ.i:ld.li:/ · root a=æ ng=ŋ u=∅ ee=i: l=l d=d
- 4606324 · **dis·quieza·ly** /ˌdɪsˈkwaɪ.zɑ.li:/ · root qu=k+w ie=aɪ z=z a=ɑ
- 4606546 · **ingueen·er** /ɪŋˈi:n.ɚ/ · root i=ɪ ng=ŋ u=∅ ee=i: n=n

trigram:
- 4604163 · **satiqueurk** /ˈsɑ.tʰi:.kɚk/ · root s=s a=ɑ t=t i=i: que=k ur=ɚ k=k
- 4604551 · **unshacioust** /ənˈʃeɪ.ʃəst/ · root u=ə n=n sh=ʃ a=eɪ ci=ʃ ou=ə s=s t=t
- 4604830 · **tourgeoier·al** /tʰɚʒˈwɚ.əl/ · root t=t our=ɚ ge=ʒ oi=w er=ɚ
- 4604835 · **radieu·er** /ˈræˌdu.ɚ/ · root r=r a=æ d=d ieu=u
- 4604922 · **mikeout·ed** /ˈmaɪ.kʰaʊt.əd/ · root m=m i=aɪ ke=k ou=aʊ t=t

### budget:consonant-run-root

Rules: `maxConsonantLetters 4`, `maxConsonantGraphemes 4`, `spellingBudget:respell`. Five or more consonant letters in a row in the root.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 18 / 20000 (0.09%) | 145 / 20000 (0.72%) | – |

legacy:
- 4604452 · **cainschy** /ˈkʰeɪnsˌtʃi:/ · root c=k ains=eɪ+n+s ch=tʃ y=i:
- 4604811 · **crelthsty·ing** /ˈkʰrɛlθ.sti:.ɪŋ/ · root c=k r=r e=ɛ l=l th=θ s=s t=t y=i:
- 4606858 · **waurnshi·es** /ˈwɔrnˌʃi:z/ · root w=w au=ɔ r=r n=n sh=ʃ y=i:
- 4610531 · **cridspri·es** /ˈkʰrɪd.spri:z/ · root c=k r=r i=ɪ d=d s=s p=p r=r y=i:
- 4611801 · **turnspy·ing** /ˈtʰɚn.spi:.ɪŋ/ · root t=t ur=ɚ n=n s=s p=p y=i:

trigram:
- 4604409 · **dongynth** /ˈdɑn.dʒənθ/ · root d=d o=ɑ n=n g=dʒ y=ɪ n=n th=θ
- 4604443 · **flynd·ing** /ˈflaɪnd.ɪŋ/ · root f=f l=l y=aɪ n=n d=d
- 4604658 · **gunnyth** /ˈgʌˌni:θ/ · root g=g u=ʌ nn=n y=i: th=θ
- 4604811 · **chrealthsty·ing** /ˈkʰrɛlθ.sti:.ɪŋ/ · root ch=k r=r ea=ɛ l=l th=θ s=s t=t y=i:
- 4604897 · **imystraill·ed** /ˈaɪˌmaɪ.streɪld/ · root i=aɪ m=m y=aɪ s=s t=t r=r ai=eɪ lle=l

### budget:final-consonants-root

Rules: `maxFinalConsonantLetters 3`. Four or more consonant letters at the end of the root.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 103 / 20000 (0.52%) | 149 / 20000 (0.74%) | – |

legacy:
- 4604063 · **whilthi·es** /ˈwɪl.θaɪz/ · root wh=w i=ɪ l=l th=θ y=aɪ
- 4604195 · **sandsi·ed** /ˈsænd.si:d/ · root s=s a=æ n=n d=d s=s y=i:
- 4604366 · **wurpri·es** /ˈwɚ.praɪz/ · root w=w ur=ɚ p=p r=r y=aɪ
- 4604411 · **rowlgy** /ˈrəʊlˌdʒi:/ · root r=r ow=əʊ l=l g=dʒ y=i:
- 4604452 · **cainschy** /ˈkʰeɪnsˌtʃi:/ · root c=k ains=eɪ+n+s ch=tʃ y=i:

trigram:
- 4604366 · **whirpri·es** /ˈwɚ.praɪz/ · root wh=w ir=ɚ p=p r=r y=aɪ
- 4604409 · **dongynth** /ˈdɑn.dʒənθ/ · root d=d o=ɑ n=n g=dʒ y=ɪ n=n th=θ
- 4604443 · **flynd·ing** /ˈflaɪnd.ɪŋ/ · root f=f l=l y=aɪ n=n d=d
- 4604452 · **caineschy** /ˈkʰeɪnsˌtʃi:/ · root c=k ai=eɪ ne=n s=s ch=tʃ y=i:
- 4604480 · **batchy** /ˈbæ.tʃi:/ · root b=b a=æ tch=tʃ y=i:

### budget:vowel-run-word

Rules: `(join) no rule`. Three or more vowel letters in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 71 / 20000 (0.35%) | 248 / 20000 (1.24%) | – |

legacy:
- 4604791 · **gigeait** /ˈgɪʒˌeɪt/ · root g=g i=ɪ ge=ʒ ai=eɪ t=t
- 4604835 · **radoo·er** /ˈræˌdu.ɚ/ · root r=r a=æ d=d oo=u
- 4604840 · **cacia·ed** /ˈkʰæ.ʃəd/ · root c=k a=æ ci=ʃ a=ə
- 4605359 · **cursia·ing** /ˈkʰɚʒ.ə.ɪŋ/ · root c=k ur=ɚ si=ʒ a=ə
- 4605476 · **queas·ing** /ˈkʰwɛs.ɪŋ/ · root qu=k+w ea=ɛ s=s

trigram:
- 4604163 · **satiqueurk** /ˈsɑ.tʰi:.kɚk/ · root s=s a=ɑ t=t i=i: que=k ur=ɚ k=k
- 4604483 · **rounau·ing** /raʊˈnaʊ.ɪŋ/ · root r=r ou=aʊ n=n au=aʊ
- 4604551 · **unshacioust** /ənˈʃeɪ.ʃəst/ · root u=ə n=n sh=ʃ a=eɪ ci=ʃ ou=ə s=s t=t
- 4604663 · **plexia·ing** /ˈpʰlɛk.ʃə.ɪŋ/ · root p=p l=l e=ɛ x=k i=ʃ a=ə
- 4604691 · **daisua·ed** /ˈdeɪʒ.wəd/ · root d=d ai=eɪ s=ʒ u=w a=ə

### budget:consonant-run-word

Rules: `consonant-letter cap at the join`. Five or more consonant letters in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 25 / 20000 (0.13%) | 162 / 20000 (0.81%) | – |

legacy:
- 4604051 · **rheterth·ly** /ˈrɜ.tʰɚθ.li:/ · root rh=r e=ɜ t=t er=ɚ th=θ
- 4604452 · **cainschy** /ˈkʰeɪnsˌtʃi:/ · root c=k ains=eɪ+n+s ch=tʃ y=i:
- 4604639 · **nopormpt·s** /ˈnəʊ.pɚmpts/ · root n=n o=əʊ p=p or=ɚ m=m p=p t=t
- 4604811 · **crelthsty·ing** /ˈkʰrɛlθ.sti:.ɪŋ/ · root c=k r=r e=ɛ l=l th=θ s=s t=t y=i:
- 4611801 · **turnspy·ing** /ˈtʰɚn.spi:.ɪŋ/ · root t=t ur=ɚ n=n s=s p=p y=i:

trigram:
- 4604051 · **rheterth·ly** /ˈrɜ.tʰɚθ.li:/ · root rh=r e=ɜ t=t er=ɚ th=θ
- 4604409 · **dongynth** /ˈdɑn.dʒənθ/ · root d=d o=ɑ n=n g=dʒ y=ɪ n=n th=θ
- 4604443 · **flynd·ing** /ˈflaɪnd.ɪŋ/ · root f=f l=l y=aɪ n=n d=d
- 4604639 · **nopermpt·s** /ˈnəʊ.pɚmpts/ · root n=n o=əʊ p=p er=ɚ m=m p=p t=t
- 4604658 · **gunnyth** /ˈgʌˌni:θ/ · root g=g u=ʌ nn=n y=i: th=θ

## Junction and letter repairs

### junction:lost-sound

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`, `iw-to-w`, `uw-to-w`, `iy-to-y`. A root sound left with no letters of its own (a deleted vowel or consonant).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 78 / 20000 (0.39%) | 0 / 20000 (0.00%) | – |

legacy:
- 4605316 · **dickest** /ˈdɪkˌsɛst/ · root d=d i=ɪ ck=k e=ɛ s=s t=t
- 4605697 · **ankert·s** /ˈæŋk.sɚts/ · root a=æ n=ŋ k=k er=ɚ t=t
- 4606369 · **powent·s** /ˈpʰəʊˌwɛnts/ · root p=p ow=əʊ e=ɛ n=n t=t
- 4607168 · **ickensant·ing** /ˈɪkˌsɛn.sənt.ɪŋ/ · root i=ɪ ck=k e=ɛ n=n s=s a=ə n=n t=t
- 4607276 · **cickeest·ing** /ˈsɪk.si:st.ɪŋ/ · root c=s i=ɪ ck=k ee=i: s=s t=t

### junction:same-letter-two-sounds

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`. Two adjacent letter groups for different sounds where the first ends with the letter the second starts with (`c·c` /k s/ as in `accent`, `e·e`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 2 / 20000 (0.01%) | 55 / 20000 (0.28%) | – |

legacy:
- 4604093 · **ittergeen** /ɪˈtʰɚʒ.i:n/ · root i=ɪ tt=t er=ɚ ge=ʒ e=i: n=n
- 4619256 · **rugeet·ly** /ˈruʒˌi:t.li:/ · root r=r u=u ge=ʒ e=i: t=t

trigram:
- 4604306 · **seccenose** /sɪk.sɪˈnəʊs/ · root s=s e=ɪ c=k c=s e=ɛ n=n o=əʊ se=s
- 4604387 · **saccede·s** /ˈsæk.si:dz/ · root s=s a=æ c=k c=s e=i: de=d
- 4604657 · **accentemensin·able** /ˈæk.sən.təˌmɛn.sən.ə.bəl/ · root a=æ c=k c=s e=ə n=n t=t e=ə m=m e=ɛ n=n s=s i=ɪ n=n
- 4604667 · **perccitous** /ˈpʰɚk.sə.tʰəs/ · root p=p er=ɚ c=k c=s i=ə t=t ou=ə s=s
- 4604836 · **scroccell** /skrəʊkˈsɛl/ · root s=s c=k r=r o=əʊ c=k c=s e=ɛ ll=l

### junction:tripled-letter

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`. The same letter three times in a row in the root (`birgeeer`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 20000 (0.00%) | 0 / 20000 (0.00%) | – |

### junction:false-digraph-h

Rules: `(none today)`, `#514`. A consonant group ending in s, c, t, p or g, then an `h` group for /h/: the pair reads as `sh`, `ch`, `th`, `ph`, `gh` (`wosheek` /wɑz.hi:k/).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 44 / 20000 (0.22%) | 42 / 20000 (0.21%) | – |

legacy:
- 4604019 · **reathat** /ˈri:t.hət/ · root r=r ea=i: t=t h=h a=ə t=t
- 4604032 · **sothiek** /ˌsʌtˈhi:k/ · root s=s o=ʌ t=t h=h ie=i: k=k
- 4604360 · **prighin** /ˈpʰrɪgˌhɪn/ · root p=p r=r i=ɪ g=g h=h i=ɪ n=n
- 4604447 · **dis·warthet** /ˌdɪsˈwɚtˌhɛt/ · root w=w ar=ɚ t=t h=h e=ɛ t=t
- 4604898 · **inshold** /ˈaɪns.həld/ · root i=aɪ n=n s=s h=h o=ə l=l d=d

trigram:
- 4604019 · **rethet** /ˈri:t.hət/ · root r=r e=i: t=t h=h e=ə t=t
- 4604032 · **subtheek** /ˌsʌtˈhi:k/ · root s=s ub=ʌ t=t h=h ee=i: k=k
- 4604360 · **prighin** /ˈpʰrɪgˌhɪn/ · root p=p r=r i=ɪ g=g h=h i=ɪ n=n
- 4604447 · **dis·whirthet** /ˌdɪsˈwɚtˌhɛt/ · root wh=w ir=ɚ t=t h=h e=ɛ t=t
- 4604729 · **closhug** /ˈkʰləʊsˌhʌg/ · root c=k l=l o=əʊ s=s h=h u=ʌ g=g

## Joins

### join-fires:y-to-i

Rules: `y-to-i`. Affixed words where `y-to-i` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 218 / 10384 (2.10%) | 186 / 10384 (1.79%) | – |

legacy:
- 4604002 · **sirini·es** /ˈsɪ.rə.ni:z/ · root s=s i=ɪ r=r i=ə n=n y=i:
- 4604063 · **whilthi·es** /ˈwɪl.θaɪz/ · root wh=w i=ɪ l=l th=θ y=aɪ
- 4604076 · **pochi·es** /ˈpʰʌ.ki:z/ · root p=p o=ʌ ch=k y=i:
- 4604112 · **groptigi·es** /ˈgrɑp.tʰəˌdʒi:z/ · root g=g r=r o=ɑ p=p t=t i=ə g=dʒ y=i:
- 4604195 · **sandsi·ed** /ˈsænd.si:d/ · root s=s a=æ n=n d=d s=s y=i:

trigram:
- 4604002 · **searani·es** /ˈsɪ.rə.ni:z/ · root s=s ea=ɪ r=r a=ə n=n y=i:
- 4604076 · **pucki·es** /ˈpʰʌ.ki:z/ · root p=p u=ʌ ck=k y=i:
- 4604112 · **groptogi·es** /ˈgrɑp.tʰəˌdʒi:z/ · root g=g r=r o=ɑ p=p t=t o=ə g=dʒ y=i:
- 4604267 · **hirefi·es** /ˈhaɪr.faɪz/ · root h=h i=aɪ re=r f=f y=aɪ
- 4604310 · **dicki·ed** /dɪˈkʰi:d/ · root d=d i=ɪ ck=k y=i:

### join-fires:suffix-spelled-es

Rules: `suffix-spelled-es`. Affixed words where `suffix-spelled-es` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 122 / 10384 (1.17%) | 105 / 10384 (1.01%) | – |

legacy:
- 4604002 · **sirini·es** /ˈsɪ.rə.ni:z/ · root s=s i=ɪ r=r i=ə n=n y=i:
- 4604063 · **whilthi·es** /ˈwɪl.θaɪz/ · root wh=w i=ɪ l=l th=θ y=aɪ
- 4604076 · **pochi·es** /ˈpʰʌ.ki:z/ · root p=p o=ʌ ch=k y=i:
- 4604112 · **groptigi·es** /ˈgrɑp.tʰəˌdʒi:z/ · root g=g r=r o=ɑ p=p t=t i=ə g=dʒ y=i:
- 4604267 · **hirefi·es** /ˈhaɪr.faɪz/ · root h=h ire=aɪ+r f=f y=aɪ

trigram:
- 4604002 · **searani·es** /ˈsɪ.rə.ni:z/ · root s=s ea=ɪ r=r a=ə n=n y=i:
- 4604076 · **pucki·es** /ˈpʰʌ.ki:z/ · root p=p u=ʌ ck=k y=i:
- 4604112 · **groptogi·es** /ˈgrɑp.tʰəˌdʒi:z/ · root g=g r=r o=ɑ p=p t=t o=ə g=dʒ y=i:
- 4604267 · **hirefi·es** /ˈhaɪr.faɪz/ · root h=h i=aɪ re=r f=f y=aɪ
- 4604366 · **whirpri·es** /ˈwɚ.praɪz/ · root wh=w ir=ɚ p=p r=r y=aɪ

### join-fires:drop-silent-e:final-e

Rules: `drop-silent-e:final-e`. Affixed words where `drop-silent-e:final-e` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 1058 / 10384 (10.19%) | 1194 / 10384 (11.50%) | – |

legacy:
- 4604028 · **ifib·ing** /ɪˈfaɪb.ɪŋ/ · root i=ɪ f=f i=aɪ b=b e=∅
- 4604030 · **stat·ed** /ˈsteɪt.ɪd/ · root s=s t=t a=eɪ t=t e=∅
- 4604045 · **spelliv·ed** /ˈspɛ.lɪvd/ · root s=s p=p e=ɛ ll=l i=ɪ ve=v
- 4604046 · **sasev·ing** /ˈsɑ.si:v.ɪŋ/ · root s=s a=ɑ s=s e=i: v=v e=∅
- 4604068 · **dap·ing** /ˈdeɪp.ɪŋ/ · root d=d a=eɪ p=p e=∅

trigram:
- 4604015 · **un·plon·ing** /ˌʌnˈpʰləʊn.ɪŋ/ · root p=p l=l o=əʊ ne=n
- 4604030 · **stat·ed** /ˈsteɪt.ɪd/ · root s=s t=t a=eɪ te=t
- 4604045 · **speliv·ed** /ˈspɛ.lɪvd/ · root s=s p=p e=ɛ l=l i=ɪ ve=v
- 4604046 · **sasiv·ing** /ˈsɑ.si:v.ɪŋ/ · root s=s a=ɑ s=s i=i: ve=v
- 4604077 · **lat·ed** /ˈleɪt.ɪd/ · root l=l a=eɪ te=t

### join-fires:drop-silent-e:closed

Rules: `drop-silent-e:closed`. Affixed words where `drop-silent-e:closed` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 196 / 10384 (1.89%) | 306 / 10384 (2.95%) | – |

legacy:
- 4604184 · **mos·es** /ˈməʊz.əz/ · root m=m o=əʊ s=z e=∅
- 4604393 · **gres·es** /ˈgri:s.ɪz/ · root g=g r=r e=i: s=s e=∅
- 4604397 · **facas·es** /ˈfæ.keɪs.ɪz/ · root f=f a=æ c=k ase=eɪ+s
- 4604541 · **combiblas·es** /ˈkʰʌm.bə.bleɪz.ɪz/ · root c=k o=ʌ m=m b=b i=ɪ b=b l=l ase=eɪ+z
- 4604607 · **pas·es** /ˈpʰeɪz.əz/ · root p=p a=eɪ s=z e=∅

trigram:
- 4604123 · **theteenc·es** /θi:ˈtʰi:ns.ɪz/ · root th=θ e=i: t=t ee=i: n=n ce=s
- 4604184 · **mos·es** /ˈməʊz.əz/ · root m=m o=əʊ se=z
- 4604192 · **pivilenc·es** /ˈpʰi:v.ləns.ɪz/ · root p=p i=i: vi=v l=l e=ə n=n ce=s
- 4604393 · **greas·es** /ˈgri:s.ɪz/ · root g=g r=r ea=i: se=s
- 4604397 · **facas·es** /ˈfæ.keɪs.ɪz/ · root f=f a=æ c=k a=eɪ se=s

### join-fires:double-consonant

Rules: `double-consonant`. Affixed words where `double-consonant` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 216 / 10384 (2.08%) | 204 / 10384 (1.96%) | – |

legacy:
- 4604023 · **spobb·ed** /spɑbd/ · root s=s p=p o=ɑ b=b
- 4604107 · **murgerncett·ing** /mɚˈgɚnˌsɛt.ɪŋ/ · root m=m ur=ɚ g=g er=ɚ n=n c=s e=ɛ t=t
- 4604213 · **pankwogg·ed** /ˈpʰɑŋˌkʰwɑgd/ · root p=p a=ɑ nk=ŋ+k w=w o=ɑ g=g
- 4604246 · **fropp·ing** /ˈfrʌp.ɪŋ/ · root f=f r=r o=ʌ p=p
- 4604333 · **disperr·ing** /ˈdɪˌspɛr.ɪŋ/ · root d=d i=ɪ s=s p=p e=ɛ r=r

trigram:
- 4604023 · **spobb·ed** /spɑbd/ · root s=s p=p o=ɑ b=b
- 4604246 · **frupp·ing** /ˈfrʌp.ɪŋ/ · root f=f r=r u=ʌ p=p
- 4604364 · **intogg·ed** /ɪnˈtʰɔgd/ · root i=ɪ n=n t=t o=ɔ g=g
- 4604390 · **stidevabsott·ed** /ˈstaɪd.vəbˌsɔt.əd/ · root s=s t=t i=aɪ de=d v=v a=ə b=b s=s o=ɔ t=t
- 4604513 · **riftinn·ing** /ˌrɪfˈtʰɪn.ɪŋ/ · root r=r i=ɪ f=f t=t i=ɪ n=n

### join-fires:double-voiceless-s

Rules: `double-voiceless-s`. Affixed words where `double-voiceless-s` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 9 / 10384 (0.09%) | 18 / 10384 (0.17%) | – |

legacy:
- 4606918 · **dis·ceckess·ed** /ˌdɪsˈsɛˌkʰɛst/ · root c=s e=ɛ ck=k e=ɛ s=s
- 4616953 · **ipperfess·ing** /ɪˈpɚˌfɛs.ɪŋ/ · root i=ɪ pp=p er=ɚ f=f e=ɛ s=s
- 4618240 · **plackiss·ing** /plæˈkʰɪs.ɪŋ/ · root p=p l=l a=æ ck=k i=ɪ s=s
- 4618424 · **shass·ed** /ʃæst/ · root sh=ʃ a=æ s=s
- 4618640 · **un·thriss·ed** /ˌʌnˈθrɪst/ · root th=θ r=r i=ɪ s=s

trigram:
- 4605894 · **crejess·ing** /ˌkʰri:ˈdʒɜs.ɪŋ/ · root c=k r=r e=i: j=dʒ e=ɜ s=s
- 4606348 · **in·dess·er** /ˌɪnˈdɛs.ɚ/ · root d=d e=ɛ s=s
- 4606446 · **bruss·ed** /brʌst/ · root b=b r=r u=ʌ s=s
- 4607185 · **bredass·er** /brɪˈdæs.ɚ/ · root b=b r=r e=ɪ d=d a=æ s=s
- 4611113 · **dess·ing** /ˈdɛs.ɪŋ/ · root d=d e=ɛ s=s

### join-fires:voiced-s-to-zz

Rules: `voiced-s-to-zz`. Affixed words where `voiced-s-to-zz` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 5 / 10384 (0.05%) | 3 / 10384 (0.03%) | – |

legacy:
- 4612576 · **lishizz·able** /ˈlɪˌʃɪz.ə.bəl/ · root l=l i=ɪ sh=ʃ i=ɪ s=z
- 4614551 · **scihermezz·ed** /ˈsaɪ.hɚˌmɛzd/ · root sc=s i=aɪ h=h er=ɚ m=m e=ɛ s=z
- 4617381 · **grinstizz·es** /ˌgrɪnˈstɪz.ɪz/ · root g=g r=r i=ɪ n=n s=s t=t i=ɪ s=z
- 4620106 · **blozz·es** /ˈblʌz.ɪz/ · root b=b l=l o=ʌ s=z
- 4621079 · **pripozz·es** /pʰrɪˈpʰɑz.əz/ · root p=p r=r i=ɪ p=p o=ɑ s=z

trigram:
- 4612576 · **lishizz·able** /ˈlɪˌʃɪz.ə.bəl/ · root l=l i=ɪ sh=ʃ i=ɪ s=z
- 4617381 · **grinstizz·es** /ˌgrɪnˈstɪz.ɪz/ · root g=g r=r i=ɪ n=n s=s t=t i=ɪ s=z
- 4621079 · **prepozz·es** /pʰrɪˈpʰɑz.əz/ · root p=p r=r e=ɪ p=p o=ɑ s=z

### join-fires:hard-c-to-ck

Rules: `hard-c-to-ck`. Affixed words where `hard-c-to-ck` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 1 / 10384 (0.01%) | 78 / 10384 (0.75%) | – |

legacy:
- 4610629 · **fulbock·able** /ˈfʊlˌbɑk.ə.bəl/ · root f=f u=ʊ l=l b=b o=ɑ c=k

trigram:
- 4604049 · **fick·ing** /ˈfɪk.ɪŋ/ · root f=f i=ɪ c=k
- 4604605 · **pack·ing** /ˈpʰæk.ɪŋ/ · root p=p a=æ c=k
- 4604629 · **rick·er** /ˈrɪk.ɚ/ · root r=r i=ɪ c=k
- 4604749 · **strigick·ing** /strəˈdʒɪk.ɪŋ/ · root s=s t=t r=r i=ɪ g=dʒ i=ɪ c=k
- 4604991 · **fick·ed** /fɪkt/ · root f=f i=ɪ c=k

### join-fires:unstressed-ic-to-ick

Rules: `unstressed-ic-to-ick`. Affixed words where `unstressed-ic-to-ick` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 10384 (0.00%) | 39 / 10384 (0.38%) | – |

trigram:
- 4604313 · **dersimick·ed** /ˈdɚʒ.mɪkt/ · root d=d er=ɚ si=ʒ m=m i=ɪ c=k
- 4604814 · **margildodick·er** /mɑr.dʒəlˈdu.dɪk.ɚ/ · root m=m a=ɑ r=r g=dʒ i=ə l=l d=d o=u d=d i=ɪ c=k
- 4604942 · **mirick·ed** /ˈmaɪ.rɪkt/ · root m=m i=aɪ r=r i=ɪ c=k
- 4605144 · **lalick·ed** /ˈlæ.lɪkt/ · root l=l a=æ l=l i=ɪ c=k
- 4605182 · **dinfick·ed** /ˈdɪn.fɪkt/ · root d=d i=ɪ n=n f=f i=ɪ c=k

### join-fires:collapse-triple-letter

Rules: `collapse-triple-letter`. Affixed words where `collapse-triple-letter` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 10384 (0.03%) | 3 / 10384 (0.03%) | – |

legacy:
- 4609431 · **mil·ly** /ˈmɪl.li:/ · root m=m i=ɪ ll=l
- 4613012 · **terdel·ly** /tʰɪrˈdɛl.li:/ · root t=t e=ɛ r=r d=d e=ɛ ll=l
- 4614156 · **cel·ly** /ˈsɛl.li:/ · root c=s e=ɛ ll=l

trigram:
- 4609431 · **mil·ly** /ˈmɪl.li:/ · root m=m i=ɪ ll=l
- 4614156 · **sel·ly** /ˈsɛl.li:/ · root s=s e=ɛ ll=l
- 4622904 · **entatil·ly** /ˈɑn.tə.tʰɪl.li:/ · root e=ɑ n=n t=t a=ə t=t i=ɪ ll=l

### join-fires:ity-velar-softening

Rules: `ity-velar-softening`. Affixed words where `ity-velar-softening` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 5 / 10384 (0.05%) | 6 / 10384 (0.06%) | – |

legacy:
- 4608361 · **dideepos·ity** /ˌdɪˌdi:ˈpʰɔs.ɪ.ti:/ · root d=d i=ɪ d=d ee=i: p=p o=ɔ c=k
- 4612665 · **re·trofis·ity** /ˌrɪˌtʰrɔˈfɪs.ɪ.ti:/ · root t=t r=r o=ɔ f=f i=ɪ ck=k
- 4613102 · **lortis·ity** /ˌlɔrˈtʰɪs.ɪ.tʰi:/ · root l=l o=ɔ r=r t=t i=ɪ ck=k
- 4613465 · **spas·ity** /ˈspɑs.ə.ti:/ · root s=s p=p a=ɑ c=k
- 4615813 · **mafis·ity** /məˈfɪs.ɪ.ti:/ · root m=m a=ə f=f i=ɪ ck=k

trigram:
- 4608361 · **didepos·ity** /ˌdɪˌdi:ˈpʰɔs.ɪ.ti:/ · root d=d i=ɪ d=d e=i: p=p o=ɔ ck=k
- 4612665 · **re·trofis·ity** /ˌrɪˌtʰrɔˈfɪs.ɪ.ti:/ · root t=t r=r o=ɔ f=f i=ɪ c=k
- 4613102 · **lortis·ity** /ˌlɔrˈtʰɪs.ɪ.tʰi:/ · root l=l o=ɔ r=r t=t i=ɪ c=k
- 4613465 · **spos·ity** /ˈspɑs.ə.ti:/ · root s=s p=p o=ɑ k=k
- 4615255 · **leas·ity** /ˈli:s.ɪ.ti:/ · root l=l ea=i: k=k

### join-fires:ity-diphthong-flattening

Rules: `ity-diphthong-flattening`. Affixed words where `ity-diphthong-flattening` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 10384 (0.00%) | 0 / 10384 (0.00%) | – |

### join-fires:budget-exceeded-cap-skipped

Rules: `budget-exceeded-cap-skipped`. Affixed words where `budget-exceeded-cap-skipped` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 157 / 10384 (1.51%) | 265 / 10384 (2.55%) | – |

legacy:
- 4604135 · **onstorld·s** /ˈɑn.stɚldz/ · root o=ɑ n=n s=s t=t or=ɚ l=l d=d
- 4604571 · **blocorth·s** /ˈblɔ.kɚθs/ · root b=b l=l o=ɔ c=k or=ɚ th=θ
- 4604639 · **nopormpt·s** /ˈnəʊ.pɚmpts/ · root n=n o=əʊ p=p or=ɚ m=m p=p t=t
- 4604661 · **ivarld·s** /ˈɪ.vɚldz/ · root i=ɪ v=v ar=ɚ l=l d=d
- 4604674 · **drashankt·s** /ˈdreɪ.ʃəŋkts/ · root d=d r=r a=eɪ sh=ʃ a=ə n=ŋ k=k t=t

trigram:
- 4604135 · **ensterld·s** /ˈɑn.stɚldz/ · root e=ɑ n=n s=s t=t er=ɚ l=l d=d
- 4604483 · **rounau·ing** /raʊˈnaʊ.ɪŋ/ · root r=r ou=aʊ n=n au=aʊ
- 4604571 · **blockorth·s** /ˈblɔ.kɚθs/ · root b=b l=l o=ɔ ck=k or=ɚ th=θ
- 4604639 · **nopermpt·s** /ˈnəʊ.pɚmpts/ · root n=n o=əʊ p=p er=ɚ m=m p=p t=t
- 4604661 · **everld·s** /ˈɪ.vɚldz/ · root e=ɪ v=v er=ɚ l=l d=d

### join-fires:consonant-letter-cap

Rules: `consonant-letter-cap`. Affixed words where `consonant-letter-cap` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 10384 (0.00%) | 0 / 10384 (0.00%) | – |

### join:e-dropped-from-vowel

Rules: `drop-silent-e:final-e`. The join's drop-e took an e that is part of a vowel's letters (`nakee`+`ed` → `naked`, `sishue`+`ing` → `sishuing`). Groups ending in `re` (`ure`, `ere` for /ɚ/) are left to the next row or left out, since `cured` is English.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 84 / 10384 (0.81%) | 90 / 10384 (0.87%) | – |

legacy:
- 4604310 · **dike·ed** /dɪˈkʰi:d/ · root d=d i=ɪ k=k ee=i:
- 4604406 · **lugeckhi·ing** /ˈlu.dʒɛk.hi:.ɪŋ/ · root l=l u=u g=dʒ e=ɛ ck=k h=h ie=i:
- 4604725 · **e·ing** /ˈi:.ɪŋ/ · root ee=i:
- 4604878 · **screqu·er** /ˈskri:.kʰwə.ɚ/ · root s=s c=k r=r e=i: qu=k+w e=ə
- 4605130 · **fre·ing** /ˈfri:.ɪŋ/ · root f=f r=r ee=i:

trigram:
- 4604195 · **sandse·ed** /ˈsænd.si:d/ · root s=s a=æ n=n d=d s=s ee=i:
- 4604406 · **lugexh·ing** /ˈlu.dʒɛk.hi:.ɪŋ/ · root l=l u=u g=dʒ e=ɛ x=k h=h e=i:
- 4604485 · **subt·ed** /ˈsʌ.teɪd/ · root s=s ub=ʌ t=t e=eɪ
- 4604725 · **e·ing** /ˈi:.ɪŋ/ · root ee=i:
- 4604918 · **colos·est** /ˈkʰɚʒ.i:.ɪst/ · root c=k olo=ɚ s=ʒ e=i:

### join:e-dropped-from-re

Rules: `drop-silent-e:final-e`, `#549`. The join's drop-e took the e of an `re` group for /ɚ/ after a consonant letter (`mabre`+`ing` → `mabring`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 21 / 10384 (0.20%) | 0 / 10384 (0.00%) | – |

legacy:
- 4604795 · **lugeifr·al** /ˌluʒ.əˈfɚ.əl/ · root l=l u=u ge=ʒ i=ə f=f re=ɚ
- 4605217 · **pridr·ed** /ˈpʰraɪ.dɚd/ · root p=p r=r i=aɪ d=d re=ɚ
- 4605749 · **formr·er** /ˈfɔr.mɚ.ɚ/ · root f=f o=ɔ r=r m=m re=ɚ
- 4606035 · **ivowdr·ed** /ɪˈvaʊ.dɚd/ · root i=ɪ v=v ow=aʊ d=d re=ɚ
- 4606229 · **scofr·ed** /ˈskɑ.fɚd/ · root s=s c=k o=ɑ f=f re=ɚ

### join:soft-ge-before-a-o-u

Rules: `drop-silent-e:final-e`, `#545`, `#504`. The join's drop-e took the e of a `ge`/`dge` group for /dʒ/ (or `ce` for /s/) before a, o or u (`sige`+`al` → `sigal`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 8 / 10384 (0.08%) | 13 / 10384 (0.13%) | – |

legacy:
- 4606844 · **breg·able** /ˈbrɛdʒ.ə.bəl/ · root b=b r=r e=ɛ ge=dʒ
- 4608256 · **cang·al** /ˈkʰændʒ.əl/ · root c=k a=æ n=n ge=dʒ
- 4612347 · **imag·al** /ˌɪˈmɑdʒ.əl/ · root i=ɪ m=m a=ɑ ge=dʒ
- 4616487 · **smodg·able** /ˈsmʌdʒ.ə.bəl/ · root s=s m=m o=ʌ dge=dʒ
- 4616521 · **mag·able** /ˈmeɪdʒ.ə.bəl/ · root m=m a=eɪ ge=dʒ

trigram:
- 4606844 · **bredg·able** /ˈbrɛdʒ.ə.bəl/ · root b=b r=r e=ɛ dge=dʒ
- 4607861 · **mac·able** /ˈmeɪs.ə.bəl/ · root m=m a=eɪ ce=s
- 4608256 · **cang·al** /ˈkʰændʒ.əl/ · root c=k a=æ n=n ge=dʒ
- 4608591 · **lac·al** /ˈleɪs.əl/ · root l=l a=eɪ ce=s
- 4608754 · **linfesic·al** /lɪn.fɪˈzaɪs.əl/ · root l=l i=ɪ n=n f=f e=ɪ s=z i=aɪ ce=s

### join:silent-e-kept

Rules: `drop-silent-e:closed`. A consonant group ending in a silent e kept before a vowel suffix (`bake`+`ing` left as `bakeing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 10384 (0.00%) | 0 / 10384 (0.00%) | – |

### join:y-left-before-suffix

Rules: `y-to-i`, `silentE:swap (ye)`. Root still ends in consonant + y before a suffix that does not start with i (`gry`+`ed`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 1 / 9945 (0.01%) | 0 / 9945 (0.00%) | – |

legacy:
- 4620762 · **ly·ed** /laɪd/ · root l=l ye=aɪ

### join:ii

Rules: `y-to-i`, `no-final-i`. Root ends in i and the suffix starts with i (`thrai`+`ing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 10 / 9945 (0.10%) | 17 / 9945 (0.17%) | – |

legacy:
- 4604406 · **lugeckhi·ing** /ˈlu.dʒɛk.hi:.ɪŋ/ · root l=l u=u g=dʒ e=ɛ ck=k h=h ie=i:
- 4606941 · **iturti·ing** /ˈɪ.tʰɚ.ʃə.ɪŋ/ · root i=ɪ t=t ur=ɚ ti=ʃ e=ə
- 4607982 · **hithi·ing** /hɪˈði:.ɪŋ/ · root h=h i=ɪ th=ð ie=i:
- 4608086 · **pri·ing** /ˈpʰraɪ.ɪŋ/ · root p=p r=r ie=aɪ
- 4608926 · **vursi·ing** /ˈvɚʒ.ə.ɪŋ/ · root v=v ur=ɚ si=ʒ e=ə

trigram:
- 4606075 · **un·bookti·ing** /ˌʌnˈbʊk.tʰaɪ.ɪŋ/ · root b=b oo=ʊ k=k t=t ie=aɪ
- 4606597 · **henmoi·ing** /ˈhɛnˌmɔɪ.ɪŋ/ · root h=h e=ɛ n=n m=m oi=ɔɪ
- 4607295 · **shari·ity** /ˌʃæˈrɪ.ə.ti:/ · root sh=ʃ a=æ r=r ie=ɪ
- 4608642 · **lenfanai·ing** /ˈlɛn.fə.naɪ.ɪŋ/ · root l=l e=ɛ n=n f=f a=ə n=n ai=aɪ
- 4609800 · **groili·ing** /ˈgrɔɪ.laɪ.ɪŋ/ · root g=g r=r oi=ɔɪ l=l i=aɪ

### join:doubled-vowel-group-letter

Rules: `double-consonant`, `double-voiceless-s`, `voiced-s-to-zz`. A join doubling copied the last letter of a vowel group (`wer`+`ing` → `werring`; `ir`, `ur`, `or` for /ɚ/). English does this after stressed /ɚ/ (`stirring`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 12 / 10384 (0.12%) | 15 / 10384 (0.14%) | – |

legacy:
- 4605203 · **oswurr·ed** /ɔˈswɚd/ · root o=ɔ s=s w=w ur=ɚ
- 4605668 · **fecerr·er** /ˌfi:ˈsɚ.ɚ/ · root f=f e=i: c=s er=ɚ
- 4607256 · **hurr·est** /ˈhɚ.əst/ · root h=h ur=ɚ
- 4608176 · **caplerr·ed** /ˌkʰɑˈpʰlɚd/ · root c=k a=ɑ p=p l=l er=ɚ
- 4608202 · **bizerr·ing** /ˌbaɪˈzɚ.ɪŋ/ · root b=b i=aɪ z=z er=ɚ

trigram:
- 4605203 · **ausewerr·ed** /ɔˈswɚd/ · root au=ɔ s=s ew=w er=ɚ
- 4605668 · **fecerr·er** /ˌfi:ˈsɚ.ɚ/ · root f=f e=i: c=s er=ɚ
- 4607256 · **herr·est** /ˈhɚ.əst/ · root h=h er=ɚ
- 4608176 · **coplarr·ed** /ˌkʰɑˈpʰlɚd/ · root c=k o=ɑ p=p l=l ar=ɚ
- 4608202 · **bisorr·ing** /ˌbaɪˈzɚ.ɪŋ/ · root b=b i=aɪ s=z or=ɚ

### join:doubled-after-group

Rules: `double-consonant`. A join doubling after a vowel written with two or more letters, or inside a consonant group of two or more letters (`colon`+`ed` → `colonned` with `olo`=/ɚ/; `ffe`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 1 / 10384 (0.01%) | 3 / 10384 (0.03%) | – |

legacy:
- 4620001 · **genedd·ing** /ˈdʒɛnd.ɪŋ/ · root g=dʒ e=ɛ n=n ed=d

trigram:
- 4608292 · **gloredd·er** /ˈglɚd.ɚ/ · root g=g l=l ore=ɚ d=d
- 4609205 · **colonn·ing** /ˈkʰɚn.ɪŋ/ · root c=k olo=ɚ n=n
- 4621891 · **un·fluxcepp·ed** /ˌʌnˈflʌˌkʰɛpt/ · root f=f l=l u=ʌ x=k ce=ɛ p=p

### join:tripled-letter

Rules: `collapse-triple-letter`. The same letter three times in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 10384 (0.00%) | 0 / 10384 (0.00%) | – |

### join:ity-letters-kept

Rules: `ity-velar-softening`, `ity-diphthong-flattening`. An `-ity` rule changed the root's sound but found no letters to change.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 63 (9.5%) | 5 / 63 (7.9%) | – |

legacy:
- 4604953 · **ontowgrit·ity** /ˌʌn.tʰəʊˈgrɪt.ə.ti:/ · root o=ʌ n=n t=t ow=əʊ g=g r=r i=aɪ t=t
- 4608640 · **ansblid·ity** /ˌænzˈblɪd.ə.tʰi:/ · root a=æ n=n s=z b=b l=l i=aɪ d=d e=∅
- 4615255 · **lec·ity** /ˈli:s.ɪ.ti:/ · root l=l e=i: c=k e=∅
- 4618231 · **thid·ity** /ˈθɪd.ə.ti:/ · root th=θ i=aɪ d=d e=∅
- 4622781 · **sackim·ity** /sækˈsɪm.ɪ.ti:/ · root s=s a=æ ck=k ime=aɪ+m

trigram:
- 4604953 · **untogrit·ity** /ˌʌn.tʰəʊˈgrɪt.ə.ti:/ · root u=ʌ n=n t=t o=əʊ g=g r=r i=aɪ te=t
- 4608640 · **ansblid·ity** /ˌænzˈblɪd.ə.tʰi:/ · root a=æ n=n s=z b=b l=l i=aɪ de=d
- 4618231 · **thyd·ity** /ˈθɪd.ə.ti:/ · root th=θ y=aɪ de=d
- 4622781 · **sacksim·ity** /sækˈsɪm.ɪ.ti:/ · root s=s a=æ ck=k s=s i=aɪ m=m
- 4623466 · **cild·ity** /ˈsɪld.ə.tʰi:/ · root c=s i=aɪ l=l d=d

### join:three-vowels

Rules: `(none)`. Three or more vowel letters across the root–suffix join (`spau`+`ed`, `ritia`+`ing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 43 / 9945 (0.43%) | 97 / 9945 (0.98%) | – |

legacy:
- 4604835 · **radoo·er** /ˈræˌdu.ɚ/ · root r=r a=æ d=d oo=u
- 4604840 · **cacia·ed** /ˈkʰæ.ʃəd/ · root c=k a=æ ci=ʃ a=ə
- 4605359 · **cursia·ing** /ˈkʰɚʒ.ə.ɪŋ/ · root c=k ur=ɚ si=ʒ a=ə
- 4605917 · **blugea·ing** /ˈbluʒ.ə.ɪŋ/ · root b=b l=l u=u ge=ʒ a=ə
- 4607230 · **re·cipethesoo·ity** /ˌrɪˌsaɪp.θɪˈsʊ.ɪ.tʰi:/ · root c=s ipe=aɪ+p th=θ e=ɛ s=s oo=ʊ

trigram:
- 4604483 · **rounau·ing** /raʊˈnaʊ.ɪŋ/ · root r=r ou=aʊ n=n au=aʊ
- 4604663 · **plexia·ing** /ˈpʰlɛk.ʃə.ɪŋ/ · root p=p l=l e=ɛ x=k i=ʃ a=ə
- 4604691 · **daisua·ed** /ˈdeɪʒ.wəd/ · root d=d ai=eɪ s=ʒ u=w a=ə
- 4604835 · **radieu·er** /ˈræˌdu.ɚ/ · root r=r a=æ d=d ieu=u
- 4604878 · **screqua·er** /ˈskri:.kʰwə.ɚ/ · root s=s c=k r=r e=i: q=k u=w a=ə

## Legacy: words where each named edit fired (trace, `baseSpelling.edits`)

| edit | words |
|---|---:|
| `spellingRule:magic-e` | 1382 |
| `silentE:marker` | 1366 |
| `silentE:swap` | 1088 |
| `hardLetter:hard-c` | 616 |
| `spellingRule:oa-to-split` | 427 |
| `letterContext:hard-c-onset` | 324 |
| `spellingRule:no-final-i` | 294 |
| `silentE:append` | 233 |
| `medialOnsetDoubling` | 212 |
| `spellingRule:cw-to-qu` | 195 |
| `letterContext:soft-c` | 177 |
| `deduplicateSyllableJoin` | 106 |
| `orthographicRepair:hard-g-silent-u` | 102 |
| `spellingRule:ie-ue-hard-c-to-k` | 63 |
| `medialClosureSpelling` | 44 |
| `spellingRule:ae-unsplit-to-ai` | 44 |
| `spellingRule:gz-to-x` | 38 |
| `spellingRule:magic-e-ie-ue` | 37 |
| `spellingRule:cst-to-xt` | 35 |
| `spellingRule:nc-to-nk` | 30 |
| `spellingRule:ae-hard-c-to-k` | 28 |
| `spellingBudget:respell` | 27 |
| `spellingRule:iw-to-w` | 27 |
| `spellingRule:ckt-to-ct` | 26 |
| `spellingRule:ks-to-x` | 24 |
| `spellingRule:cw-before-u-to-kw` | 13 |
| `spellingRule:ae-before-e-coda` | 12 |
| `deduplicateAdjacentLetters` | 9 |
| `spellingRule:uw-to-w` | 8 |
| `spellingRule:ie-ue-before-e-coda` | 8 |
| `spellingRule:no-final-v` | 7 |
| `spellingRule:iy-to-y` | 5 |
| `spellingRule:ow-cluster-simplify` | 4 |
| `spellingRule:ae-hard-g-to-gue` | 2 |
| `spellingRule:cx-to-x` | 2 |
| `spellingRule:sibilant-s-epenthesis` | 1 |

## Legacy: doubling at selection (trace, `graphemeSelections[].doubling.result`)

| sound:form | words |
|---|---:|
| `l:ll` | 276 |
| `s:ss` | 191 |
| `k:ck` | 150 |
| `f:ff` | 105 |
| `n:nn` | 82 |
| `t:tt` | 77 |
| `m:mm` | 49 |
| `r:rr` | 42 |
| `z:zz` | 39 |
| `b:bb` | 31 |
| `p:pp` | 30 |
| `d:dd` | 28 |
| `g:gg` | 13 |
