# Per-rule measures, sounds held fixed

- Generated: 50000 consecutive seeds from 3604000 (every word; 26008 affixed). Each seed's root sounds are the default generator's. `legacy` is the default generator's own word. The trigram (`fitted-pair-trigram`) spells the same root on the same spell stream, sees the same suffix, and then runs what a fitted config runs after the writer: the join rules, the budget check and the consonant-letter cap. No gap spellings, no medial onset doubler.
- Dictionary: 20848 audited CMU roots from the writer alignment (`aligned.jsonl`, one vote each), letters grouped as the aligner grouped them.
- "words" rows count words that show the pattern, over the words where it can occur. "positions" rows count sites. Examples: the first five in seed order (dictionary: alphabetical), with each root's letter groups as `letters=sounds`. Legacy groups after a rewrite can own several sounds; a group with `∅` owns letters no sound claims.

## Spelling rules

### rule:nc-to-nk

Rules: `nc-to-nk`. The rule's pattern `nc(?=[^eiyaouhlr]|$)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 39 / 50000 (0.08%) | 45 / 20848 (0.22%) |

trigram:
- 3604041 · **bunccent** /ˈbʌŋkˌsɛnt/ · root b=b u=ʌ n=ŋ c=k c=s e=ɛ n=n t=t
- 3605029 · **un·wominct** /ˌʌnˈwɑˌmɪŋkt/ · root w=w o=ɑ m=m i=ɪ n=ŋ c=k t=t
- 3607279 · **leepinct·est** /ˌli:ˈpʰɪŋkt.ɪst/ · root l=l ee=i: p=p i=ɪ n=ŋ c=k t=t
- 3608033 · **trunc·s** /tʰrʌŋks/ · root t=t r=r u=ʌ n=ŋ c=k
- 3608137 · **tinct·ed** /ˈtʰɪŋkt.ɪd/ · root t=t i=ɪ n=ŋ c=k t=t

dictionary:
- **acupuncture**  · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- **adjunct**  · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t
- **blancmange**  · root b=b l=l a=ə ncm=m a=ɑ n=n ge=dʒ
- **bronc**  · root b=b r=r o=ɑ n=ŋ c=k
- **compunction**  · root c=k o=ə m=m p=p u=ʌ n=ŋ c=k ti=ʃ o=ə n=n

### rule:ae-hard-c-to-k

Rules: `ae-hard-c-to-k`. The rule's pattern `(?<=ae)(ck?)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 0 / 50000 (0.00%) | 0 / 20848 (0.00%) |

### rule:ae-hard-g-to-gue

Rules: `ae-hard-g-to-gue`. The rule's pattern `(a)(e)(g)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 1 / 50000 (0.00%) | 0 / 20848 (0.00%) |

trigram:
- 3627383 · **maegag·es** /ˌmeɪʒˈeɪdʒ.əz/ · root m=m ae=eɪ g=ʒ a=eɪ ge=dʒ

### rule:ie-ue-hard-c-to-k

Rules: `ie-ue-hard-c-to-k`. The rule's pattern `(?<=[iu]e)(ck?)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 2 / 50000 (0.00%) | 3 / 50000 (0.01%) | 0 / 20848 (0.00%) |

legacy:
- 3611906 · **quecspas** /ˈkʰwɛk.spəs/ · root qu=k+w e=ɛ c=k s=s p=p a=ə s=s
- 3624952 · **quectazulep·er** /ˈkʰwɛk.tʰə.zu.li:p.ɚ/ · root qu=k+w e=ɛ c=k t=t a=ə z=z u=u l=l e=i: p=p e=∅

trigram:
- 3610005 · **guectotry** /ˈgɛk.tʰəˌtʰri:/ · root gu=g e=ɛ c=k t=t o=ə t=t r=r y=i:
- 3624952 · **quectozoolip·er** /ˈkʰwɛk.tʰə.zu.li:p.ɚ/ · root q=k u=w e=ɛ c=k t=t o=ə z=z oo=u l=l i=i: p=p
- 3634538 · **quecteem·ed** /ˈkʰwɛk.tʰi:md/ · root q=k u=w e=ɛ c=k t=t ee=i: m=m

### rule:magic-e

Rules: `magic-e`. The rule's pattern `([aiouy])(e)([bcdfghjklmnpqrstvwxyz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 109 / 50000 (0.22%) | 41 / 20848 (0.20%) |

trigram:
- 3604438 · **heiruel·ing** /ɪˈrul.ɪŋ/ · root hei=ɛ r=r ue=u l=l
- 3606710 · **pieb** /pʰaɪb/ · root p=p ie=aɪ b=b
- 3606813 · **ondued·er** /ˈɑnˌdud.ɚ/ · root o=ɑ n=n d=d ue=u d=d
- 3606973 · **etoed·s** /ˈɪˌtʰəʊdz/ · root e=ɪ t=t oe=əʊ d=d
- 3607175 · **duesming** /ˈduz.mɪŋ/ · root d=d ue=u s=z m=m i=ɪ ng=ŋ

dictionary:
- **accrued**  · root a=ə cc=k r=r ue=u d=d
- **argued**  · root a=ɑ r=r g=g+j ue=u d=d
- **barbecued**  · root b=b a=ɑ r=r b=b e=ɪ c=k+j ue=u d=d
- **belied**  · root b=b e=ɪ l=l ie=aɪ d=d
- **blued**  · root b=b l=l ue=u d=d

### rule:magic-e-ie-ue

Rules: `magic-e-ie-ue`. The rule's pattern `([iu])(e)([bcdfghjklmnpqrstvwxyz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 60 / 50000 (0.12%) | 31 / 20848 (0.15%) |

trigram:
- 3604438 · **heiruel·ing** /ɪˈrul.ɪŋ/ · root hei=ɛ r=r ue=u l=l
- 3606710 · **pieb** /pʰaɪb/ · root p=p ie=aɪ b=b
- 3606813 · **ondued·er** /ˈɑnˌdud.ɚ/ · root o=ɑ n=n d=d ue=u d=d
- 3607175 · **duesming** /ˈduz.mɪŋ/ · root d=d ue=u s=z m=m i=ɪ ng=ŋ
- 3608737 · **tied·ing** /ˈtaɪd.ɪŋ/ · root t=t ie=aɪ d=d

dictionary:
- **accrued**  · root a=ə cc=k r=r ue=u d=d
- **argued**  · root a=ɑ r=r g=g+j ue=u d=d
- **barbecued**  · root b=b a=ɑ r=r b=b e=ɪ c=k+j ue=u d=d
- **belied**  · root b=b e=ɪ l=l ie=aɪ d=d
- **blued**  · root b=b l=l ue=u d=d

### rule:ie-ue-before-e-coda

Rules: `ie-ue-before-e-coda`. The rule's pattern `([iu])(e)([bcdfgjklmnpqrstvz]e)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 2 / 50000 (0.00%) | 0 / 20848 (0.00%) |

trigram:
- 3615508 · **tieveries·es** /ˈtʰaɪv.ri:z.ɪz/ · root t=t ie=aɪ ve=v r=r ie=i: s=z
- 3615708 · **dieverenogim** /ˈdaɪvˌri:.nə.dʒəm/ · root d=d ie=aɪ ve=v r=r e=i: n=n o=ə g=dʒ i=ə m=m

### rule:ae-before-e-coda

Rules: `ae-before-e-coda`. The rule's pattern `(a)(e)([bcdfghjklmnpqrstvwxz]u?e|nge)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 0 / 50000 (0.00%) | 0 / 20848 (0.00%) |

### rule:ae-unsplit-to-ai

Rules: `ae-unsplit-to-ai`. The rule's pattern `(a)(e)([a-z]+)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 12 / 50000 (0.02%) | 4 / 20848 (0.02%) |

trigram:
- 3610090 · **agaet·est** /ˈeɪ.dʒi:t.ɪst/ · root a=eɪ g=dʒ ae=i: t=t
- 3611560 · **paest** /pʰi:st/ · root p=p ae=i: s=s t=t
- 3611579 · **daemplant·s** /ˈdi:m.plənts/ · root d=d ae=i: m=m p=p l=l a=ə n=n t=t
- 3612791 · **praet·ing** /ˈpʰri:t.ɪŋ/ · root p=p r=r ae=i: t=t
- 3616786 · **barchaet** /ˈbɑr.kʰi:t/ · root b=b a=ɑ r=r ch=k ae=i: t=t

dictionary:
- **aesthete**  · root ae=ɛ s=s th=θ e=i: te=t
- **aesthetic**  · root ae=ɛ s=s th=θ e=ɛ t=t i=ɪ c=k
- **aesthetically**  · root ae=ɛ s=s th=θ e=ɛ t=t i=ɪ c=k all=l y=i:
- **maelstrom**  · root m=m ae=eɪ l=l s=s t=t r=r o=ə m=m

### rule:oa-to-split

Rules: `oa-to-split`. The rule's pattern `(oa)([bcdklmnpstvz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 166 / 50000 (0.33%) | 197 / 50000 (0.39%) | 83 / 20848 (0.40%) |

legacy:
- 3604029 · **noadscos·es** /ˈnəʊd.skəs.ɪz/ · root n=n oa=əʊ d=d s=s c=k o=ə s=s
- 3604210 · **roalsha** /ˈrəʊl.ʃə/ · root r=r oa=əʊ l=l sh=ʃ a=ə
- 3605609 · **keavroak** /kʰi:vˈrəʊk/ · root k=k ea=i: v=v r=r oa=əʊ k=k
- 3606183 · **rehoap·s** /ˈri:.həʊps/ · root r=r e=i: h=h oa=əʊ p=p
- 3606396 · **voalsancijin** /ˈvəʊl.sənˌsɪ.dʒɪn/ · root v=v oa=əʊ l=l s=s a=ə n=n c=s i=ɪ j=dʒ i=ɪ n=n

trigram:
- 3604058 · **storeboat** /ˈstɔrˌbəʊt/ · root s=s t=t o=ɔ re=r b=b oa=əʊ t=t
- 3604126 · **roatsma·s** /ˈrəʊt.sməz/ · root r=r oa=əʊ t=t s=s m=m a=ə
- 3604413 · **ploatmergaha** /ˈpʰləʊt.mɚ.gɑ.hə/ · root p=p l=l oa=əʊ t=t m=m er=ɚ g=g a=ɑ h=h a=ə
- 3604648 · **soap·ing** /ˈsəʊp.ɪŋ/ · root s=s oa=əʊ p=p
- 3604915 · **coadva** /ˈkʰəʊd.və/ · root c=k oa=əʊ d=d v=v a=ə

dictionary:
- **afloat**  · root a=ə f=f l=l oa=əʊ t=t
- **bemoan**  · root b=b e=ɪ m=m oa=əʊ n=n
- **bloat**  · root b=b l=l oa=əʊ t=t
- **boat**  · root b=b oa=əʊ t=t
- **boathouse**  · root b=b oa=əʊ t=t h=h ou=aʊ se=s

### rule:ew-cluster-simplify

Rules: `ew-cluster-simplify`. The rule's pattern `ew(?=[bcdfghjklmnpqrstvwxyz]{2})` (syllable scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 2 / 50000 (0.00%) | 0 / 20848 (0.00%) |

trigram:
- 3621309 · **sinewst·ed** /sənˈjust.ɪd/ · root s=s i=ɪ n=n+j ew=u s=s t=t
- 3649345 · **crewst·s** /kʰwusts/ · root c=k r=w ew=u s=s t=t

### rule:ow-cluster-simplify

Rules: `ow-cluster-simplify`. The rule's pattern `(ow)(?=[bcdfghjklmnpqrstvwxyz]{2})` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 8 / 50000 (0.02%) | 3 / 20848 (0.01%) |

trigram:
- 3607766 · **marrowth** /ˈmɛˌrəʊθ/ · root m=m a=ɛ rr=r ow=əʊ th=θ
- 3609586 · **idownc·es** /ɪˈdəʊns.əz/ · root i=ɪ d=d ow=əʊ n=n ce=s
- 3615853 · **growth** /grəʊθ/ · root g=g r=r ow=əʊ th=θ
- 3615912 · **artowch** /ˈɑr.tʰəʊtʃ/ · root a=ɑ r=r t=t ow=əʊ ch=tʃ
- 3621945 · **hessbowst** /ˌhɛsˈbəʊst/ · root h=h e=ɛ ss=s b=b ow=əʊ s=s t=t

dictionary:
- **growth**  · root g=g r=r ow=əʊ th=θ
- **unbeknownst**  · root u=ə n=n b=b e=i: kn=n ow=əʊ n=n s=s t=t
- **undergrowth**  · root u=ʌ n=n d=d er=ɚ g=g r=r ow=əʊ th=θ

### rule:ks-to-x

Rules: `ks-to-x`. The rule's pattern `(?<=[aeiouy]c|[aeiouyn])ks` (both scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 193 / 50000 (0.39%) | 342 / 50000 (0.68%) | 35 / 20848 (0.17%) |

legacy:
- 3604041 · **bunksent** /ˈbʌŋkˌsɛnt/ · root b=b u=ʌ n=ŋ k=k s=s e=ɛ n=n t=t
- 3604214 · **beshiekshe** /ˈbi:.ʃi:k.ʃə/ · root b=b e=i: sh=ʃ ie=i: k=k sh=ʃ e=ə
- 3604724 · **bronkstif** /ˈbrʌŋk.stəf/ · root b=b r=r o=ʌ n=ŋ k=k s=s t=t i=ɪ f=f
- 3605265 · **icksa** /ˈɪk.sə/ · root i=ɪ ck=k s=s a=ə
- 3605606 · **flanksind·ing** /ˈflæŋk.saɪnd.ɪŋ/ · root f=f l=l a=æ n=ŋ k=k s=s i=aɪ n=n d=d

trigram:
- 3604214 · **beashiksha** /ˈbi:.ʃi:k.ʃə/ · root b=b ea=i: sh=ʃ i=i: k=k sh=ʃ a=ə
- 3604694 · **flacksigh·s** /fləkˈsaɪz/ · root f=f l=l a=æ ck=k s=s igh=aɪ
- 3604724 · **brunkstif** /ˈbrʌŋk.stəf/ · root b=b r=r u=ʌ n=ŋ k=k s=s t=t i=ɪ f=f
- 3604982 · **meekspinny** /mi:kˈspɪ.ni:/ · root m=m ee=i: k=k s=s p=p i=ɪ nn=n y=i:
- 3605326 · **wikshe·s** /ˈwɪk.ʃəz/ · root w=w i=ɪ k=k sh=ʃ e=ə

dictionary:
- **backseat**  · root b=b a=æ ck=k s=s ea=i: t=t
- **backside**  · root b=b a=æ ck=k s=s i=aɪ de=d
- **backslapping**  · root b=b a=æ ck=k s=s l=l a=æ pp=p i=ɪ ng=ŋ
- **backslash**  · root b=b a=æ ck=k s=s l=l a=æ sh=ʃ
- **backslide**  · root b=b a=æ ck=k s=s l=l i=aɪ de=d

### rule:cx-to-x

Rules: `cx-to-x`. The rule's pattern `cx` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 0 / 50000 (0.00%) | 0 / 20848 (0.00%) |

### rule:cst-to-xt

Rules: `cst-to-xt`. The rule's pattern `cs(?=t)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 21 / 50000 (0.04%) | 3 / 20848 (0.01%) |

trigram:
- 3608974 · **acstaint·ness** /ˈækˌsteɪnt.nəs/ · root a=æ c=k s=s t=t ai=eɪ n=n t=t
- 3609295 · **ticsterc** /ˌtʰɪkˈstɚk/ · root t=t i=ɪ c=k s=s t=t er=ɚ c=k
- 3609656 · **sticstate** /stɪkˈsteɪt/ · root s=s t=t i=ɪ c=k s=s t=t a=eɪ te=t
- 3609670 · **guffrecst·ed** /gəˈfri:kst.ɪd/ · root g=g u=ə ff=f r=r e=i: c=k s=s t=t
- 3611300 · **circsterled·s** /ˈsɚk.stɚldz/ · root c=s ir=ɚ c=k s=s t=t er=ɚ le=l d=d

dictionary:
- **ecstasy**  · root e=ɛ c=k s=s t=t a=ə s=s y=i:
- **ecstatic**  · root e=ɛ c=k s=s t=t a=æ t=t i=ɪ c=k
- **ecstatically**  · root e=ɛ c=k s=s t=t a=æ t=t i=ɪ c=k all=l y=i:

### rule:gz-to-x

Rules: `gz-to-x`. The rule's pattern `gz(?=[aeiouy])` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 17 / 50000 (0.03%) | 42 / 50000 (0.08%) | 1 / 20848 (0.00%) |

legacy:
- 3607482 · **shigzant** /ˈʃɪg.zənt/ · root sh=ʃ i=ɪ g=g z=z a=ə n=n t=t
- 3607498 · **furmeagzir·s** /fɚˈmɛg.zɪrz/ · root f=f ur=ɚ m=m ea=ɛ g=g z=z i=ɪ r=r
- 3608535 · **digzo·ed** /dɪgˈzəʊd/ · root d=d i=ɪ g=g z=z o=əʊ
- 3608724 · **lantegzald** /lənˈtʰɛg.zəld/ · root l=l a=ə n=n t=t e=ɛ g=g z=z a=ə l=l d=d
- 3611925 · **bigzat·ly** /ˈbɪg.zət.li:/ · root b=b i=ɪ g=g z=z a=ə t=t

trigram:
- 3607482 · **schigzent** /ˈʃɪg.zənt/ · root sch=ʃ i=ɪ g=g z=z e=ə n=n t=t
- 3608535 · **digzo·ed** /dɪgˈzəʊd/ · root d=d i=ɪ g=g z=z o=əʊ
- 3611346 · **drenegzip** /drəˈnɛg.zəp/ · root d=d r=r e=ə n=n e=ɛ g=g z=z i=ə p=p
- 3612962 · **scoltigzer·able** /ˈskəʊlˌtɪg.zɚ.ə.bəl/ · root s=s c=k o=əʊ l=l t=t i=ɪ g=g z=z er=ɚ
- 3613929 · **curvabigzel** /ˈkʰɚ.və.bɪg.zəl/ · root c=k ur=ɚ v=v a=ə b=b i=ɪ g=g z=z e=ə l=l

dictionary:
- **zigzag**  · root z=z i=ɪ g=g z=z a=æ g=g

### rule:sibilant-s-epenthesis

Rules: `sibilant-s-epenthesis`. The rule's pattern `((?:t?ch)|sh)s` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 17 / 50000 (0.03%) | 3 / 20848 (0.01%) |

trigram:
- 3607041 · **fuchsia** /ˈfu.ʃə/ · root f=f u=u chsi=ʃ a=ə
- 3611001 · **fuchsia·ly** /ˈfʊ.ʃə.li:/ · root f=f u=ʊ chsi=ʃ a=ə
- 3615046 · **defuchsia** /dɪˈfʌ.ʃə/ · root d=d e=ɪ f=f u=ʌ chsi=ʃ a=ə
- 3615494 · **uchsia·ing** /ˈju.ʃə.ɪŋ/ · root u=j+u chsi=ʃ a=ə
- 3618806 · **uchsia·ing** /ˈju.ʃə.ɪŋ/ · root u=j+u chsi=ʃ a=ə

dictionary:
- **dachshund**  · root d=d a=ɑ ch=k s=s h=h u=ʊ n=n d=d
- **fuchsias**  · root f=f u=j+u chsi=ʃ a=ə s=z
- **touchstone**  · root t=t ou=ʌ ch=tʃ s=s t=t o=əʊ ne=n

### rule:cw-before-u-to-kw

Rules: `cw-before-u-to-kw`. The rule's pattern `cw(?=u)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 0 / 50000 (0.00%) | 0 / 20848 (0.00%) |

### rule:cw-to-qu

Rules: `cw-to-qu`. The rule's pattern `cw(?!u)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 0 / 50000 (0.00%) | 0 / 20848 (0.00%) |

### rule:no-final-v

Rules: `no-final-v`. The rule's pattern `v$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 17 / 50000 (0.03%) | 2 / 20848 (0.01%) |

trigram:
- 3604404 · **eperv·ed** /ˈɪ.pɚvd/ · root e=ɪ p=p er=ɚ v=v
- 3613980 · **varev** /ˈvɛ.rəv/ · root v=v a=ɛ r=r e=ə v=v
- 3619804 · **unsev** /ˈʌn.səv/ · root u=ʌ n=n s=s e=ə v=v
- 3620161 · **olorev** /ˈʌ.lɚv/ · root o=ʌ l=l ore=ɚ v=v
- 3621595 · **re·baanoev** /ˌrɪˈbɑ.nuv/ · root b=b aa=ɑ n=n oe=u v=v

dictionary:
- **rev**  · root r=r e=ɛ v=v
- **v**  · root v=v+i:

### rule:no-final-j

Rules: `no-final-j`. The rule's pattern `j$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 2 / 50000 (0.00%) | 2 / 20848 (0.01%) |

trigram:
- 3619654 · **isonalajj** /ˈɪ.sə.nə.lædʒ/ · root i=ɪ s=s o=ə n=n a=ə l=l a=æ jj=dʒ
- 3649779 · **un·rhajj·ed** /ˌʌnˈrædʒd/ · root rh=r a=æ jj=dʒ

dictionary:
- **hajj**  · root h=h a=æ jj=dʒ
- **j**  · root j=dʒ+eɪ

### rule:no-final-i

Rules: `no-final-i`. The rule's pattern `i$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 25 / 50000 (0.05%) | 231 / 50000 (0.46%) | 79 / 20848 (0.38%) |

legacy:
- 3606485 · **re·ai·ed** /ˌrɪˈeɪd/ · root ai=eɪ
- 3608464 · **blangai** /ˈblæŋˌeɪ/ · root b=b l=l a=æ ng=ŋ ai=eɪ
- 3612653 · **sperthli·s** /spɚθˈlaɪz/ · root s=s p=p er=ɚ th=θ l=l i=aɪ
- 3615286 · **smevai** /ˈsmi:ˌveɪ/ · root s=s m=m e=i: v=v ai=eɪ
- 3615963 · **thri·s** /θraɪz/ · root th=θ r=r i=aɪ

trigram:
- 3604146 · **crougemi** /ˈkʰruʒ.mi:/ · root c=k r=r ou=u ge=ʒ m=m i=i:
- 3604966 · **yathni·ing** /jəθˈni:.ɪŋ/ · root y=j a=ə th=θ n=n i=i:
- 3605296 · **faucambi·ing** /fɔˈkʰeɪm.baɪ.ɪŋ/ · root f=f au=ɔ c=k a=eɪ m=m b=b i=aɪ
- 3605832 · **thegi** /θi:ʒˈi:/ · root th=θ e=i: g=ʒ i=i:
- 3605876 · **twetaisui·s** /ˈtʰwɛ.tʰeɪʒ.wi:z/ · root t=t w=w e=ɛ t=t ai=eɪ s=ʒ u=w i=i:

dictionary:
- **alibi**  · root a=æ l=l i=ə b=b i=aɪ
- **alkali**  · root a=æ l=l k=k a=ə l=l i=aɪ
- **anti**  · root a=æ n=n t=t i=i:
- **bi**  · root b=b i=aɪ
- **bikini**  · root b=b i=ɪ k=k i=i: n=n i=i:

### rule:ngx-to-nks

Rules: `ngx-to-nks`. The rule's pattern `ngx` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 0 / 50000 (0.00%) | 0 / 20848 (0.00%) |

### rule:eng-to-ing

Rules: `eng-to-ing`. The rule's pattern `eng(?=s?$)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 1 / 50000 (0.00%) | 1 / 20848 (0.00%) |

trigram:
- 3619157 · **femleng** /ˈfɛmˌlɛŋ/ · root f=f e=ɛ m=m l=l e=ɛ ng=ŋ

dictionary:
- **ginseng**  · root g=dʒ i=ɪ n=n s=s e=ɛ ng=ŋ

### rule:ngk-to-nk

Rules: `ngk-to-nk`. The rule's pattern `ng([kc])` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 0 / 50000 (0.00%) | 0 / 20848 (0.00%) |

### rule:ckt-to-ct

Rules: `ckt-to-ct`. The rule's pattern `ckt` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 16 / 50000 (0.03%) | 4 / 20848 (0.02%) |

trigram:
- 3606692 · **tacktsmabdine** /ˈtʰækt.sməbˌdi:n/ · root t=t a=æ ck=k t=t s=s m=m a=ə b=b d=d i=i: ne=n
- 3611375 · **tocktaisafea** /ˈtʰɑk.tʰeɪ.zeɪ.fə/ · root t=t o=ɑ ck=k t=t ai=eɪ s=z a=eɪ fe=f a=ə
- 3612052 · **kicktotimbyhaw·ly** /ˈkʰɪk.tɑ.tʰəm.bi:.hɔ.li:/ · root k=k i=ɪ ck=k t=t o=ɑ t=t i=ɪ m=m b=b y=i: h=h aw=ɔ
- 3614178 · **gacktsmal** /ˈgækt.sməl/ · root g=g a=æ ck=k t=t s=s m=m a=ə l=l
- 3617735 · **checktore·s** /ˌtʃɛkˈtʰɔrz/ · root ch=tʃ e=ɛ ck=k t=t o=ɔ re=r

dictionary:
- **backtrack**  · root b=b a=æ ck=k t=t r=r a=æ ck=k
- **blacktop**  · root b=b l=l a=æ ck=k t=t o=ɑ p=p
- **cocktail**  · root c=k o=ɑ ck=k t=t ai=eɪ l=l
- **necktie**  · root n=n e=ɛ ck=k t=t ie=aɪ

### rule:iy-to-y

Rules: `iy-to-y`. The rule's pattern `iy` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 11 / 50000 (0.02%) | 4 / 20848 (0.02%) |

trigram:
- 3610320 · **over·bivalusiy** /ˈəʊ.vɚˌbɪ.vəˌluʒ.i:/ · root b=b i=ɪ v=v a=ə l=l u=u si=ʒ y=i:
- 3615632 · **floiyendet** /flɔɪˈjɛn.dət/ · root f=f l=l oi=ɔɪ y=j e=ɛ n=n d=d e=ə t=t
- 3616158 · **exiypag** /ˈɛk.ʃɪˌpʰæg/ · root e=ɛ x=k i=ʃ y=ɪ p=p a=æ g=g
- 3616248 · **subtaziy·s** /ˈsʌˌtʰeɪʒ.i:z/ · root s=s ub=ʌ t=t a=eɪ zi=ʒ y=i:
- 3618123 · **pursiy** /ˈpʰɚʒ.aɪ/ · root p=p ur=ɚ si=ʒ y=aɪ

dictionary:
- **aliyah**  · root a=ə l=l i=i: yah=ə
- **multiyear**  · root m=m u=ʌ l=l t=t i=i: y=j ea=i: r=r
- **sukiyaki**  · root s=s u=u ki=k y=i: a=ɑ k=k i=i:
- **teriyaki**  · root t=t e=ɛ r=r i=ɪ y=j a=ɑ k=k i=i:

### rule:uw-to-w

Rules: `uw-to-w`. The rule's pattern `uw` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 1 / 50000 (0.00%) | 1 / 20848 (0.00%) |

trigram:
- 3651245 · **eluworesiat·ed** /ˈɪ.luˌwʊ.ri:ʒ.ət.əd/ · root e=ɪ l=l u=u w=w o=ʊ r=r e=i: si=ʒ a=ə te=t

dictionary:
- **thruway**  · root th=θ r=r u=u w=w ay=eɪ

### rule:iw-to-w

Rules: `iw-to-w`. The rule's pattern `iw` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 20 / 50000 (0.04%) | 6 / 20848 (0.03%) |

trigram:
- 3606686 · **sertiwarr·ed** /sɚˈtʰɪˌwɔrd/ · root s=s er=ɚ t=t i=ɪ w=w a=ɔ r=r
- 3608102 · **diwid·s** /ˈdi:.wədz/ · root d=d i=i: w=w i=ɪ d=d
- 3609093 · **latiwid** /leɪʒˈwɪd/ · root l=l a=eɪ ti=ʒ w=w i=ɪ d=d
- 3610713 · **coclusiwab·al** /kʰəˌkʰluʒˈwɑb.əl/ · root c=k o=ə c=k l=l u=u si=ʒ w=w a=ɑ b=b
- 3610777 · **shiwoolient·s** /ʃəˈwʊl.jənts/ · root sh=ʃ i=ɪ w=w oo=ʊ l=l i=j e=ə n=n t=t

dictionary:
- **antiwar**  · root a=æ n=n t=t i=aɪ w=w a=ɔ r=r
- **bailiwick**  · root b=b ai=eɪ l=l i=ɪ w=w i=ɪ ck=k
- **biweekly**  · root b=b i=aɪ w=w ee=i: k=k l=l y=i:
- **handiwork**  · root h=h a=æ n=n d=d i=i: w=w or=ɚ k=k
- **kiwi**  · root k=k i=i: w=w i=i:

### kw:qu-share

Rules: `cw-to-qu`, `cw-before-u-to-kw`, `#486 slip 2`. Adjacent /k w/ in the root: share whose letters start with `qu` (`quack`), against `kw`, `cw`, `cqu`, `ckw`…

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 529 / 592 (89.4%) | 482 / 592 (81.4%) | 258 / 288 (89.6%) |

legacy:
- 3604068 · **queaberd·ed** /ˈkʰwi:.bɚd.ɪd/ · root qu=k+w ea=i: b=b er=ɚ d=d
- 3604173 · **quide·s** /kʰwaɪdz/ · root qu=k+w ide=aɪ+d
- 3604189 · **quir·s** /kʰwɪrz/ · root qu=k+w i=ɪ r=r
- 3604224 · **feiquod** /ˈfi:ˌkʰwɔd/ · root f=f ei=i: qu=k+w o=ɔ d=d
- 3604622 · **questin** /ˈkʰwɛ.stən/ · root qu=k+w e=ɛ s=s t=t i=ɪ n=n

trigram:
- 3604173 · **quide·s** /kʰwaɪdz/ · root q=k u=w i=aɪ de=d
- 3604189 · **queer·s** /kʰwɪrz/ · root q=k u=w ee=ɪ r=r
- 3604224 · **fequod** /ˈfi:ˌkʰwɔd/ · root f=f e=i: q=k u=w o=ɔ d=d
- 3604622 · **questin** /ˈkʰwɛ.stən/ · root q=k u=w e=ɛ s=s t=t i=ɪ n=n
- 3604745 · **quidatia·ing** /ˈkwɪ.deɪ.ʃə.ɪŋ/ · root q=k u=w i=ɪ d=d a=eɪ ti=ʃ a=ə

dictionary:
- **acquaint**  · root a=ə c=k qu=w ai=eɪ n=n t=t
- **acquaintance**  · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s
- **acquaintanceship**  · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s sh=ʃ i=ɪ p=p
- **acquiesce**  · root a=æ c=k qu=w i=i: e=ɛ sce=s
- **acquiescence**  · root a=æ c=k qu=w i=i: e=ɛ s=s ce=ə n=n ce=s

### kw:kw-letters

Rules: `cw-before-u-to-kw`, `#486 slip 2`. Adjacent /k w/ written with the letters `kw` or `cw`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 58 / 592 (9.8%) | 55 / 592 (9.3%) | 20 / 288 (6.9%) |

legacy:
- 3606277 · **brinkwerd·ed** /ˈbrɪŋ.kʰwɚd.ɪd/ · root b=b r=r i=ɪ n=ŋ k=k w=w er=ɚ d=d
- 3606353 · **kwulorda** /ˌkʰwuˈlɚ.də/ · root kw=k+w u=u l=l or=ɚ d=d a=ə
- 3606835 · **wankwafe·s** /ˈwæŋˌkʰweɪvz/ · root w=w a=æ n=ŋ k=k w=w afe=eɪ+v
- 3607689 · **kwubmal·s** /ˈkʰwʌb.məlz/ · root kw=k+w u=ʌ b=b m=m a=ə l=l
- 3607736 · **hankwifesan** /ˈhæn.kwaɪf.sən/ · root h=h a=æ n=n k=k w=w ife=aɪ+f s=s a=ə n=n

trigram:
- 3604068 · **kweebird·ed** /ˈkʰwi:.bɚd.ɪd/ · root k=k w=w ee=i: b=b ir=ɚ d=d
- 3605602 · **kway·s** /kʰweɪz/ · root k=k w=w ay=eɪ
- 3605839 · **wokwort** /ˌwɑˈkʰwɚt/ · root w=w o=ɑ k=k w=w or=ɚ t=t
- 3606277 · **brinkword·ed** /ˈbrɪŋ.kʰwɚd.ɪd/ · root b=b r=r i=ɪ n=ŋ k=k w=w or=ɚ d=d
- 3607061 · **smikwind** /sməˈkʰwaɪnd/ · root s=s m=m i=ɪ k=k w=w i=aɪ n=n d=d

dictionary:
- **awkward**  · root aw=ɑ k=k w=w ar=ɚ d=d
- **backward**  · root b=b a=æ ck=k w=w ar=ɚ d=d
- **backwash**  · root b=b a=æ ck=k w=w a=ɑ sh=ʃ
- **backwater**  · root b=b a=æ ck=k w=w a=ɔ t=t er=ɚ
- **backwoods**  · root b=b a=æ ck=k w=w oo=ʊ d=d s=z

### ks:x-share-root-final

Rules: `ks-to-x`, `cx-to-x`, `hardLetter:hard-c (rootFinal tails)`, `#510`. Root ends in coda /k s/: share written `x` (`box`), against `ks`, `cks`, `cs`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 19 / 216 (8.8%) | 105 / 216 (48.6%) | 98 / 121 (81.0%) |

legacy:
- 3604769 · **schex** /skɛks/ · root s=s ch=k e=ɛ x=k+s
- 3607249 · **ustrinx·ing** /ˈʌˌstrɪŋks.ɪŋ/ · root u=ʌ s=s t=t r=r i=ɪ n=ŋ x=k+s
- 3610680 · **renainx·ly** /ˈri:.neɪŋks.li:/ · root r=r e=i: n=n ai=eɪ n=ŋ x=k+s
- 3615177 · **flax·ed** /flækst/ · root f=f l=l a=æ x=k+s
- 3618081 · **jurchersefox·ed** /ˈdʒɚ.tʃɚʒ.ə.fɔkst/ · root j=dʒ ur=ɚ ch=tʃ er=ɚ s=ʒ e=ə f=f o=ɔ x=k+s

trigram:
- 3604769 · **schex** /skɛks/ · root s=s ch=k e=ɛ x=k+s
- 3605904 · **re·faux·ing** /ˌrɪˈfɔks.ɪŋ/ · root f=f au=ɔ x=k+s
- 3607249 · **ustrinx·ing** /ˈʌˌstrɪŋks.ɪŋ/ · root u=ʌ s=s t=t r=r i=ɪ n=ŋ x=k+s
- 3607849 · **lax·ly** /ˈlæks.li:/ · root l=l a=æ x=k+s
- 3608036 · **easax** /ˈɪ.zəks/ · root ea=ɪ s=z a=ə x=k+s

dictionary:
- **affix**  · root a=æ ff=f i=ɪ x=k+s
- **annex**  · root a=æ nn=n e=ɛ x=k+s
- **anthrax**  · root a=æ n=n th=θ r=r a=æ x=k+s
- **apex**  · root a=eɪ p=p e=ɛ x=k+s
- **appendix**  · root a=ə pp=p e=ɛ n=n d=d i=ɪ x=k+s

### ks:x-share-medial

Rules: `ks-to-x`, `cst-to-xt`. Adjacent /k s/ not at the root's end: share written with an `x`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 172 / 819 (21.0%) | 317 / 819 (38.7%) | 355 / 441 (80.5%) |

legacy:
- 3604912 · **speafixt** /ˈspi:.fɪkst/ · root s=s p=p ea=i: f=f i=ɪ x=k+s t=t
- 3605771 · **gaxtan** /ˈgæk.stən/ · root g=g a=æ x=k+s t=t a=ə n=n
- 3606086 · **plextronseam·s** /ˈpʰlɛk.strən.si:mz/ · root p=p l=l e=ɛ x=k+s t=t r=r o=ə n=n s=s ea=i: m=m
- 3606297 · **haxtirdlim** /ˌhækˈstɚd.lɪm/ · root h=h a=æ x=k+s t=t ir=ɚ d=d l=l i=ɪ m=m
- 3607015 · **hixtamlured·s** /hɪkˈstæm.lɚdz/ · root h=h i=ɪ x=k+s t=t a=æ m=m l=l ure=ɚ d=d

trigram:
- 3604362 · **exanted** /ˈɛkˌseɪn.tʰɪd/ · root e=ɛ x=k+s a=eɪ n=n t=t e=ɪ d=d
- 3604596 · **mexing·ed** /ˈmɛk.sɪŋd/ · root m=m e=ɛ x=k+s i=ɪ ng=ŋ
- 3604689 · **blixus** /ˈblɪk.səs/ · root b=b l=l i=ɪ x=k+s u=ə s=s
- 3604912 · **speafixt** /ˈspi:.fɪkst/ · root s=s p=p ea=i: f=f i=ɪ x=k+s t=t
- 3605066 · **rexinfor·ly** /ˈrɛk.sən.fɚ.li:/ · root r=r e=ɛ x=k+s i=ɪ n=n f=f or=ɚ

dictionary:
- **affixing**  · root a=ə ff=f i=ɪ x=k+s i=ɪ ng=ŋ
- **ambidextrous**  · root a=æ m=m b=b i=ə d=d e=ɛ x=k+s t=t r=r ou=ə s=s
- **amoxicillin**  · root a=ə m=m o=ɔ x=k+s i=ə c=s i=ɪ ll=l i=ɪ n=n
- **annexation**  · root a=æ nn=n e=ɛ x=k+s a=eɪ ti=ʃ o=ə n=n
- **annexing**  · root a=ə nn=n e=ɛ x=k+s i=ɪ ng=ŋ

### gz:x-share

Rules: `gz-to-x`. Adjacent /g z/ before a vowel: share written with an `x` (`exam`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 77 / 95 (81.1%) | 27 / 95 (28.4%) | 53 / 54 (98.1%) |

legacy:
- 3607565 · **ilixogerny** /ˈɪ.ləg.zə.gɚ.ni:/ · root i=ɪ l=l i=ə x=g+z o=ə g=g er=ɚ n=n y=i:
- 3608830 · **oxaicustranso** /ˈɔg.zeɪ.kʰə.strən.səʊ/ · root o=ɔ x=g+z ai=eɪ c=k u=ə s=s t=t r=r a=ə n=n s=s o=əʊ
- 3610174 · **re·baxort** /ˌrɪˈbɑgˌzɔrt/ · root b=b a=ɑ x=g+z o=ɔ r=r t=t
- 3611346 · **dranneaxep** /drəˈnɛg.zəp/ · root d=d r=r a=ə nn=n ea=ɛ x=g+z e=ə p=p
- 3612495 · **pexardg·ing** /ˈpʰɛg.zɚdʒ.ɪŋ/ · root p=p e=ɛ x=g+z ar=ɚ dge=dʒ

trigram:
- 3607498 · **firmexier·s** /fɚˈmɛg.zɪrz/ · root f=f ir=ɚ m=m e=ɛ x=g+z i=ɪ er=r
- 3608830 · **awexhakestronso** /ˈɔg.zeɪ.kʰə.strən.səʊ/ · root awe=ɔ x=g h=z a=eɪ k=k e=ə s=s t=t r=r o=ə n=n s=s o=əʊ
- 3611925 · **bexhit·ly** /ˈbɪg.zət.li:/ · root b=b e=ɪ x=g h=z i=ə t=t
- 3614392 · **skaxert·ed** /ˈskæg.zɚt.ɪd/ · root s=s k=k a=æ x=g+z er=ɚ t=t
- 3614669 · **guixtexhau·s** /ˌgɪkˈstɪg.zɔz/ · root gu=g i=ɪ x=k+s t=t e=ɪ x=g+z hau=ɔ

dictionary:
- **auxiliary**  · root au=ɑ x=g+z i=ɪ l=l i=j ar=ɚ y=i:
- **coexist**  · root c=k o=əʊ e=ə x=g+z i=ɪ s=s t=t
- **coexistence**  · root c=k o=əʊ e=ɪ x=g+z i=ɪ s=s t=t e=ə n=n ce=s
- **exacerbate**  · root e=ɪ x=g+z a=æ c=s er=ɚ b=b a=eɪ te=t
- **exacerbation**  · root e=ɪ x=g+z a=æ c=s er=ɚ b=b a=eɪ ti=ʃ o=ə n=n

### ng:ink-share

Rules: `ngk-to-nk`, `ngx-to-nks`, `nc-to-nk`. Adjacent /ŋ k/: share written `nk` or `nc` (`think`, `uncle`), against `ngk`, `ngc`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 506 / 546 (92.7%) | 517 / 546 (94.7%) | 229 / 240 (95.4%) |

legacy:
- 3604040 · **fusatink·ing** /ˈfʊ.səˌtʰɪŋk.ɪŋ/ · root f=f u=ʊ s=s a=ə t=t i=ɪ n=ŋ k=k
- 3604041 · **bunksent** /ˈbʌŋkˌsɛnt/ · root b=b u=ʌ n=ŋ k=k s=s e=ɛ n=n t=t
- 3604090 · **ankicalonyinyelal** /ˈæŋˌkʰɪ.kʰə.lən.jən.jə.ləl/ · root a=æ n=ŋ k=k i=ɪ c=k a=ə l=l o=ə n=n y=j i=ə n=n y=j e=ə l=l a=ə l=l
- 3604284 · **intoncance** /ˈɪn.tʰɔŋ.kəns/ · root i=ɪ n=n t=t o=ɔ n=ŋ c=k a=ə n=n ce=s
- 3604693 · **sinkivar** /ˈsɪŋ.kʰɪ.vɚ/ · root s=s i=ɪ n=ŋ k=k i=ɪ v=v ar=ɚ

trigram:
- 3604040 · **fucitink·ing** /ˈfʊ.səˌtʰɪŋk.ɪŋ/ · root f=f u=ʊ c=s i=ə t=t i=ɪ n=ŋ k=k
- 3604041 · **bunccent** /ˈbʌŋkˌsɛnt/ · root b=b u=ʌ n=ŋ c=k c=s e=ɛ n=n t=t
- 3604090 · **ankicklanyonnulel** /ˈæŋˌkʰɪ.kʰə.lən.jən.jə.ləl/ · root a=æ n=ŋ k=k i=ɪ ck=k l=ə+l a=ə n=n y=j o=ə nn=n u=j+ə l=l e=ə l=l
- 3604284 · **intonkence** /ˈɪn.tʰɔŋ.kəns/ · root i=ɪ n=n t=t o=ɔ n=ŋ k=k e=ə n=n ce=s
- 3604693 · **synchiver** /ˈsɪŋ.kʰɪ.vɚ/ · root s=s y=ɪ n=ŋ ch=k i=ɪ v=v er=ɚ

dictionary:
- **acupuncture**  · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- **adjunct**  · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t
- **anchor**  · root a=æ n=ŋ ch=k or=ɚ
- **anchorage**  · root a=æ n=ŋ ch=k or=ɚ a=ə ge=dʒ
- **anchorman**  · root a=æ n=ŋ ch=k or=ɚ m=m a=æ n=n

## Silent e

### silent-e:split-share

Rules: `silentE:swap`, `silentE:marker`, `magic-e`, `magic-e-ie-ue`, `oa-to-split`, `ae-before-e-coda`, `ie-ue-before-e-coda`. Root-final syllable with a long vowel /eɪ aɪ i: əʊ u/ and one coda consonant: share whose root ends in the split shape (one vowel letter, consonant letters, final e: `make`, `time`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 6347 / 10346 (61.35%) | 5228 / 10346 (50.53%) | 1938 / 3154 (61.45%) |

legacy:
- 3604006 · **pondeve** /ˈpʰɔnˌdi:v/ · root p=p o=ɔ n=n d=d e=i: v=v e=∅
- 3604012 · **shrete** /ʃri:t/ · root sh=ʃ r=r e=i: t=t e=∅
- 3604014 · **tagmope·s** /ˈtʰæg.məʊps/ · root t=t a=æ g=g m=m ope=əʊ+p
- 3604022 · **trate** /tʰreɪt/ · root t=t r=r a=eɪ t=t e=∅
- 3604023 · **clive·s** /kʰlaɪvz/ · root c=k l=l ive=aɪ+v

trigram:
- 3604014 · **tagmope·s** /ˈtʰæg.məʊps/ · root t=t a=æ g=g m=m o=əʊ pe=p
- 3604021 · **andume** /ˈæn.dʒum/ · root a=æ n=n d=dʒ u=u me=m
- 3604022 · **trate** /tʰreɪt/ · root t=t r=r a=eɪ te=t
- 3604023 · **clive·s** /kʰlaɪvz/ · root c=k l=l i=aɪ ve=v
- 3604027 · **insad·ing** /ˈɪnˌseɪd.ɪŋ/ · root i=ɪ n=n s=s a=eɪ de=d

dictionary:
- **abate**  · root a=ə b=b a=eɪ te=t
- **abdicate**  · root a=æ b=b d=d i=ə c=k a=eɪ te=t
- **abide**  · root a=ə b=b i=aɪ de=d
- **ablate**  · root a=ʌ b=b l=l a=eɪ te=t
- **ablaze**  · root a=ə b=b l=l a=eɪ ze=z

### silent-e:closed-e-digraph

Rules: `magic-e`, `magic-e-ie-ue`, `ae-unsplit-to-ai`. Same syllables: share whose vowel is an e-digraph left before the coda (`tiem`, `baek`, `toek`), the shape magic-e splits.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 109 / 10346 (1.05%) | 343 / 10346 (3.32%) | 93 / 3154 (2.95%) |

legacy:
- 3604895 · **foriek** /ˈfɔˌri:k/ · root f=f o=ɔ r=r ie=i: k=k
- 3605114 · **bodlief** /ˈbʌdˌli:f/ · root b=b o=ʌ d=d l=l ie=i: f=f
- 3605150 · **souzief·s** /ˈsaʊ.zi:fs/ · root s=s ou=aʊ z=z ie=i: f=f
- 3605194 · **goriek·ed** /ˈgɑ.ri:kt/ · root g=g o=ɑ r=r ie=i: k=k
- 3605247 · **im·boiticliek·ment** /ˌɪmˈbɔɪ.tɪ.kʰli:k.mənt/ · root b=b oi=ɔɪ t=t i=ɪ c=k l=l ie=i: k=k

trigram:
- 3604057 · **upudgief** /ˈʊ.pʰə.dʒi:f/ · root u=ʊ p=p u=ʌ dg=dʒ ie=i: f=f
- 3604378 · **bies** /bi:z/ · root b=b ie=i: s=z
- 3604438 · **heiruel·ing** /ɪˈrul.ɪŋ/ · root hei=ɛ r=r ue=u l=l
- 3604547 · **bulliewn·ly** /ˈbʊl.jun.li:/ · root b=b u=ʊ ll=l i=j ew=u n=n
- 3604874 · **ederneried·ing** /ɪ.dɚˈnɛ.ri:d.ɪŋ/ · root e=ɛ d=d er=ɚ n=n e=ɛ r=r ie=i: d=d

dictionary:
- **accrued**  · root a=ə cc=k r=r ue=u d=d
- **advisories**  · root a=ə d=d v=v i=aɪ s=z or=ɚ ie=i: s=z
- **argued**  · root a=ɑ r=r g=g+j ue=u d=d
- **bankruptcies**  · root b=b a=æ n=ŋ k=k r=r u=ə p=p t=t c=s ie=i: s=z
- **barbecued**  · root b=b a=ɑ r=r b=b e=ɪ c=k+j ue=u d=d

### silent-e:after-cluster-long

Rules: `silentE codaLimit`. Root-final syllable with a long vowel and two or more coda sounds: share written as a split across the cluster (one vowel letter, two or more consonant letters, final e: `snunde`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 196 / 2254 (8.70%) | 245 / 2254 (10.87%) | 22 / 181 (12.2%) |

legacy:
- 3604010 · **dang·es** /ˈdeɪndʒ.əz/ · root d=d a=eɪ n=n ge=dʒ
- 3604056 · **kigast·ing** /ˈkʰaɪ.geɪst.ɪŋ/ · root k=k i=aɪ g=g a=eɪ s=s t=t e=∅
- 3604237 · **cagrofaste·s** /kʰɑ.grəˈfeɪsts/ · root c=k a=ɑ g=g r=r o=ə f=f a=eɪ s=s t=t e=∅
- 3604389 · **rast·est** /ˈreɪst.ɪst/ · root r=r a=eɪ s=s t=t e=∅
- 3604507 · **cotaste** /ˌkʰəʊˈtʰeɪst/ · root c=k o=əʊ t=t a=eɪ s=s t=t e=∅

trigram:
- 3604010 · **dang·es** /ˈdeɪndʒ.əz/ · root d=d a=eɪ n=n ge=dʒ
- 3604237 · **cographaste·s** /kʰɑ.grəˈfeɪsts/ · root c=k o=ɑ g=g r=r a=ə ph=f a=eɪ s=s te=t
- 3604364 · **flaste** /fleɪst/ · root f=f l=l a=eɪ s=s te=t
- 3604507 · **cotaste** /ˌkʰəʊˈtʰeɪst/ · root c=k o=əʊ t=t a=eɪ s=s te=t
- 3604536 · **un·cange** /ˌʌnˈkʰeɪndʒ/ · root c=k a=eɪ n=n ge=dʒ

dictionary:
- **aftertaste**  · root a=æ f=f t=t er=ɚ t=t a=eɪ s=s te=t
- **arrange**  · root arr=ɚ a=eɪ n=n ge=dʒ
- **baste**  · root b=b a=eɪ s=s te=t
- **change**  · root ch=tʃ a=eɪ n=n ge=dʒ
- **chaste**  · root ch=tʃ a=eɪ s=s te=t

### silent-e:final-v

Rules: `silentE:append (v)`, `no-final-v`. Root ends in the letter v.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 17 / 50000 (0.03%) | 2 / 20848 (0.01%) |

trigram:
- 3604404 · **eperv·ed** /ˈɪ.pɚvd/ · root e=ɪ p=p er=ɚ v=v
- 3613980 · **varev** /ˈvɛ.rəv/ · root v=v a=ɛ r=r e=ə v=v
- 3619804 · **unsev** /ˈʌn.səv/ · root u=ʌ n=n s=s e=ə v=v
- 3620161 · **olorev** /ˈʌ.lɚv/ · root o=ʌ l=l ore=ɚ v=v
- 3621595 · **re·baanoev** /ˌrɪˈbɑ.nuv/ · root b=b aa=ɑ n=n oe=u v=v

dictionary:
- **rev**  · root r=r e=ɛ v=v
- **v**  · root v=v+i:

### silent-e:final-j

Rules: `no-final-j`. Root ends in the letter j.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 2 / 50000 (0.00%) | 2 / 20848 (0.01%) |

trigram:
- 3619654 · **isonalajj** /ˈɪ.sə.nə.lædʒ/ · root i=ɪ s=s o=ə n=n a=ə l=l a=æ jj=dʒ
- 3649779 · **un·rhajj·ed** /ˌʌnˈrædʒd/ · root rh=r a=æ jj=dʒ

dictionary:
- **hajj**  · root h=h a=æ jj=dʒ
- **j**  · root j=dʒ+eɪ

### silent-e:hard-g-e

Rules: `silentE:marker`, `#535`. Root's last sound is /g/ and the root ends in `ge` (`smoge`), which reads /dʒ/.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 20 / 50000 (0.04%) | 0 / 50000 (0.00%) | 1 / 20848 (0.00%) |

legacy:
- 3605170 · **lauge** /lɑg/ · root l=l a=ɑ uge=ɑ+g
- 3609429 · **itege** /ˈɪ.ti:g/ · root i=ɪ t=t e=i: g=g e=∅
- 3612367 · **tauge** /tʰɑg/ · root t=t a=ɑ uge=ɑ+g
- 3612851 · **bege·s** /bi:gz/ · root b=b e=i: g=g e=∅
- 3618801 · **wage** /weɪg/ · root w=w a=eɪ g=g e=∅

dictionary:
- **renege**  · root r=r e=ɪ n=n e=ɪ ge=g

## Hard letters and letter contexts

### hard-c:inside-root

Rules: `hardLetter:hard-c (soft-letter)`, `ae-hard-c-to-k`, `ie-ue-hard-c-to-k`. Inside the root, a letter group ending in c (not ck) spells /k/ and the next letter is e, i or y (`farcew`). Letters the join drops do not count.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 53 / 50000 (0.11%) | 1 / 20848 (0.00%) |

trigram:
- 3604292 · **thacceed·s** /ˈðæ.ki:dz/ · root th=ð a=æ cc=k ee=i: d=d
- 3606937 · **occeterd·s** /əˈkʰɛ.tɚdz/ · root o=ə cc=k e=ɛ t=t er=ɚ d=d
- 3607732 · **excemple** /ˈɪk.skɪm.pəl/ · root e=ɪ x=k+s c=k e=ɛ m=m p=p le=ə+l
- 3608664 · **recessiont·s** /ˌrɪˈkʰɛ.ʃənts/ · root r=r e=ɪ c=k e=ɛ ssi=ʃ o=ə n=n t=t
- 3610531 · **occert·s** /ˈʌ.kʰɚts/ · root o=ʌ cc=k er=ɚ t=t

dictionary:
- **soccer**  · root s=s o=ɑ cc=k er=ɚ

### hard-c:at-join

Rules: `hardLetter:hard-c (sees the suffix)`, `hard-c-to-ck`, `unstressed-ic-to-ick`. After the join, the root ends in a c that spells /k/ and the suffix starts with e, i or y (`miereaced`). `-ity` roots whose /k/ becomes /s/ are left out.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 24886 (0.00%) | 77 / 24886 (0.31%) | – |

trigram:
- 3606274 · **ejutorc·ed** /əˈdʒu.tɚkt/ · root e=ɪ j=dʒ u=u t=t or=ɚ c=k
- 3606345 · **heavac·ing** /hɪˈveɪk.ɪŋ/ · root h=h ea=ɛ v=v a=eɪ c=k
- 3606836 · **enomic·ive** /ɛ.nəˈmi:k.ɪv/ · root e=ɛ n=n o=ə m=m i=i: c=k
- 3607309 · **staterc·er** /ˈstɔ.tʰɚk.ɚ/ · root s=s t=t a=ɔ t=t er=ɚ c=k
- 3607539 · **dec·ed** /di:kt/ · root d=d e=i: c=k

### hard-c:root-final-c

Rules: `hardLetter:hard-c (rootFinal)`. The rule's own test: the root ends in c, cs or cse where the c spells /k/; not -ic/-ac (single i or a for a short vowel or /ə/ before it), and not before a suffix starting t, a, o or u (`molstisc`, `bac`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 2 / 50000 (0.00%) | 237 / 50000 (0.47%) | 18 / 20848 (0.09%) |

legacy:
- 3616802 · **biters·ity** /ˌbɪˈtʰɚs.ə.ti:/ · root b=b i=ɪ t=t er=ɚ c=k
- 3652704 · **mars·ity** /ˈmɑrs.ə.ti:/ · root m=m a=ɑ r=r c=k

trigram:
- 3604663 · **hanasic** /ˈhɑ.nəˌsi:k/ · root h=h a=ɑ n=n a=æ s=s i=i: c=k
- 3604797 · **mysic** /mɪˈsaɪk/ · root m=m y=ɪ s=s i=aɪ c=k
- 3605053 · **dec** /di:k/ · root d=d e=i: c=k
- 3605319 · **heck·ed** /hɛkt/ · root h=h e=ɛ c=k
- 3605403 · **syc·s** /sɪks/ · root s=s y=ɪ c=k

dictionary:
- **arc**  · root a=ɑ r=r c=k
- **bloc**  · root b=b l=l o=ɑ c=k
- **bronc**  · root b=b r=r o=ɑ n=ŋ c=k
- **chic**  · root ch=ʃ i=i: c=k
- **cognac**  · root c=k o=əʊ gn=n a=j+æ c=k

### hard-c:ck-not-after-short

Rules: `hardLetter:hard-c (onlyAfterShortVowel)`. A `ck` group for /k/ that does not follow a single short-vowel letter (`yarck`, `eack`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 16 / 50000 (0.03%) | 1 / 20848 (0.00%) |

trigram:
- 3604544 · **hitheckle** /ˈhaɪθ.kəl/ · root h=h i=aɪ the=θ ck=k le=ə+l
- 3604758 · **fluockoff** /ˈflʊˌkʰɔf/ · root f=f l=l uo=ʊ ck=k o=ɔ ff=f
- 3605028 · **mockadelerille** /ˈmu.kʰeɪ.dəˌlɛ.rəl/ · root m=m o=u ck=k a=eɪ d=d e=ə l=l e=ɛ r=r i=ɪ lle=l
- 3607693 · **cruck·ing** /ˈkʰruk.ɪŋ/ · root c=k r=r u=u ck=k
- 3615456 · **circuicking·s** /ˈsɚ.kə.kɪŋz/ · root c=s ir=ɚ c=k ui=ə ck=k i=ɪ ng=ŋ

dictionary:
- **cuckoos**  · root c=k u=u ck=k oo=u s=z

### soft-c:before-a-o-u

Rules: `letterContext:soft-c`, `drop-silent-e (ce before -able)`. A `c` or `sc` group for /s/ followed by a, o or u, in the root or by the suffix's first letter (`canc·able`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 15 / 50000 (0.03%) | 2 / 20848 (0.01%) |

trigram:
- 3607439 · **insuscansig** /ˈɪn.sʌˌsæn.səg/ · root i=ɪ n=n s=s u=ʌ sc=s a=æ n=n s=s i=ə g=g
- 3608565 · **faucop·ous** /ˌfɔˈsəʊp.əs/ · root f=f au=ɔ c=s o=əʊ pe=p
- 3610558 · **praratica·s** /pʰrəˌræˈtʰɪ.səz/ · root p=p r=r a=æ r=r a=æ t=t i=ɪ c=s a=ə
- 3612561 · **pacarmar** /pʰəˈsɑr.mər/ · root p=p a=ə c=s a=ɑ r=r m=m a=ɑ r=r
- 3612845 · **in·splicajoy·s** /ˌɪnˈsplaɪ.sə.dʒɔɪz/ · root s=s p=p l=l i=aɪ c=s a=ə j=dʒ oy=ɔɪ

dictionary:
- **facade**  · root f=f a=ə c=s a=ɑ de=d
- **inexplicable**  · root i=ɪ n=n e=ə x=k+s p=p l=l i=ɪ c=s a=ə b=b le=ə+l

### hard-c-onset:k-before-ei-er

Rules: `letterContext:hard-c-onset`. Onset /k/ before /eɪ/ or /ɚ/ whose vowel is written with a, o or u: share spelled `k` rather than `c` (`kader` against `cader`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 0 / 850 (0.0%) | 86 / 845 (10.2%) | 13 / 305 (4.3%) |

trigram:
- 3604650 · **kardbust·ing** /ˈkʰɚd.bəst.ɪŋ/ · root k=k ar=ɚ d=d b=b u=ə s=s t=t
- 3604996 · **kate** /kʰeɪt/ · root k=k a=eɪ te=t
- 3605057 · **sokay** /ˈsʌˌkʰeɪ/ · root s=s o=ʌ k=k ay=eɪ
- 3606588 · **kard·s** /kʰɚdz/ · root k=k ar=ɚ d=d
- 3606831 · **kard·s** /kʰɚdz/ · root k=k ar=ɚ d=d

dictionary:
- **cheapskate**  · root ch=tʃ ea=i: p=p s=s k=k a=eɪ te=t
- **drunkard**  · root d=d r=r u=ʌ n=ŋ k=k ar=ɚ d=d
- **embarkation**  · root e=ɛ m=m b=b a=ɑ r=r k=k a=eɪ ti=ʃ o=ə n=n
- **kale**  · root k=k a=eɪ le=l
- **kapok**  · root k=k a=eɪ p=p o=ɑ k=k

### hard-g:g-before-e-i-y

Rules: `orthographicRepair:hard-g-silent-u`. A `g` group for /g/ followed by e, i or y inside the root (`gerk` for /gɚk/). English has these (`get`, `give`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 547 / 50000 (1.09%) | 370 / 50000 (0.74%) | 114 / 20848 (0.55%) |

legacy:
- 3604051 · **gicownit** /gəˈkʰəʊ.nɪt/ · root g=g i=ɪ c=k ow=əʊ n=n i=ɪ t=t
- 3604169 · **gismastral** /ˈgɪ.smæ.strəl/ · root g=g i=ɪ s=s m=m a=æ s=s t=t r=r a=ə l=l
- 3604229 · **cegeasyans·ed** /sɪˈgi:s.jənst/ · root c=s e=ɛ g=g ea=i: s=s y=j a=ə n=n s=s
- 3604265 · **gageen·ed** /gæˈgi:nd/ · root g=g a=æ g=g ee=i: n=n
- 3604327 · **hingye** /ˌhɪŋˈgaɪ/ · root h=h i=ɪ n=ŋ g=g ye=aɪ

trigram:
- 3604051 · **gicognate** /gəˈkʰəʊ.nɪt/ · root g=g i=ɪ c=k o=əʊ gn=n a=ɪ te=t
- 3604148 · **brangent** /ˈbræŋ.gənt/ · root b=b r=r a=æ n=ŋ g=g e=ə n=n t=t
- 3604169 · **gismastral** /ˈgɪ.smæ.strəl/ · root g=g i=ɪ s=s m=m a=æ s=s t=t r=r a=ə l=l
- 3604229 · **segecienc·ed** /sɪˈgi:s.jənst/ · root s=s e=ɛ g=g e=i: c=s i=j e=ə n=n ce=s
- 3604577 · **gigel** /gəˈdʒɛl/ · root g=g i=ɪ g=dʒ e=ɛ l=l

dictionary:
- **altogether**  · root a=ɔ l=l t=t o=ə g=g e=ɛ th=ð er=ɚ
- **anger**  · root a=æ n=ŋ g=g er=ɚ
- **anthologist**  · root a=æ n=n th=θ o=ɔ l=l o=ə g=g i=ɪ s=s t=t
- **argyle**  · root a=ɑ r=r g=g y=aɪ le=l
- **auger**  · root au=ɔ g=g er=ɚ

### hard-g:u-after-ng

Rules: `orthographicRepair:hard-g-silent-u`, `#550`. A `u` that spells no sound right after an `ng` group for /ŋ/ (`hanguive`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 220 / 50000 (0.44%) | 2 / 50000 (0.00%) | 1 / 20848 (0.00%) |

legacy:
- 3604288 · **un·arminguit·ary** /ˌʌn.ɑrˌmɪŋˈɪt.ɪr.i:/ · root a=ɑ r=r m=m i=ɪ ng=ŋ u=∅ i=ɪ t=t
- 3604312 · **rongue** /ˈrʌŋ.ə/ · root r=r o=ʌ ng=ŋ u=∅ e=ə
- 3604872 · **denonguy·s** /ˈdɛ.nɔŋ.i:z/ · root d=d e=ɛ n=n o=ɔ ng=ŋ u=∅ y=i:
- 3604909 · **nanguy·al** /ˌnɑŋˈi:.əl/ · root n=n a=ɑ ng=ŋ u=∅ y=i:
- 3605009 · **anguy·al** /ˌæŋˈi:.əl/ · root a=æ ng=ŋ u=∅ y=i:

trigram:
- 3611103 · **vinguy·ness** /vɪŋˈaɪ.nəs/ · root v=v i=ɪ ng=ŋ uy=aɪ
- 3618577 · **pringull** /ˈpʰrɪŋ.gɪl/ · root p=p r=r i=ɪ ng=ŋ u=g+ɪ ll=l

dictionary:
- **dingus**  · root d=d i=ɪ ng=ŋ u=g+ɪ s=s

### soft-g:before-a-o-u

Rules: `(none today)`, `#504`. A `g` group for /dʒ/ or /ʒ/ followed by a, o or u in the root (`gack` for /dʒæk/).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 56 / 50000 (0.11%) | 35 / 50000 (0.07%) | 2 / 20848 (0.01%) |

legacy:
- 3605696 · **goint·s** /dʒɔɪnts/ · root g=dʒ oi=ɔɪ n=n t=t
- 3607094 · **gagrowshal·ed** /ˈdʒæ.grəʊ.ʃəld/ · root g=dʒ a=æ g=g r=r ow=əʊ sh=ʃ a=ə l=l
- 3608107 · **gaint·ing** /ˈdʒeɪnt.ɪŋ/ · root g=dʒ ai=eɪ n=n t=t
- 3608618 · **goid·ing** /ˈdʒɔɪd.ɪŋ/ · root g=dʒ oi=ɔɪ d=d
- 3609446 · **ganshest** /ˈdʒæn.ʃəst/ · root g=dʒ a=æ n=n sh=ʃ e=ə s=s t=t

trigram:
- 3605175 · **elogakeepid** /ˈɛ.lɑ.dʒə.ki:.pəd/ · root e=ɛ l=l o=ɑ g=dʒ a=ə k=k ee=i: p=p i=ə d=d
- 3606144 · **ussidgego** /ˈʊˌsɪ.dʒə.dʒəʊ/ · root u=ʊ ss=s i=ɪ dg=dʒ e=ɪ g=dʒ o=əʊ
- 3608217 · **hygabserse** /ˈhaɪ.dʒəb.zɚs/ · root h=h y=aɪ g=dʒ a=ə b=b s=z er=ɚ se=s
- 3608697 · **itchregorum** /ˌɪ.tʃɚʒˈɔ.rəm/ · root i=ɪ tch=tʃ re=ɚ g=ʒ o=ɔ r=r u=ə m=m
- 3610041 · **oiteregorch** /ˈɔɪ.tʰɚʒ.ɔrk/ · root oi=ɔɪ t=t ere=ɚ g=ʒ o=ɔ r=r ch=k

dictionary:
- **algae**  · root a=æ l=l g=dʒ ae=i:
- **margarine**  · root m=m a=ɑ r=r g=dʒ ar=ɚ i=ə ne=n

## Doubling

### doubling:final-fslzk

Rules: `selection doubling (finalDoublingOnly)`, `hardLetter:hard-c (ck)`. One-syllable root, short vowel /æ ɛ ɪ ʌ ʊ ɑ ɔ/, one coda sound /f s l z k/: share written doubled (`ff ss ll zz ck`: `staff`, `kiss`, `bell`, `back`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 1083 / 1343 (80.64%) | 659 / 1355 (48.63%) | 248 / 354 (70.1%) |

legacy:
- 3604000 · **pock·s** /pʰɑks/ · root p=p o=ɑ ck=k
- 3604158 · **pass** /pʰæs/ · root p=p a=æ ss=s
- 3604159 · **hick·s** /hɪks/ · root h=h i=ɪ ck=k
- 3604266 · **praff·ed** /pʰræft/ · root p=p r=r a=æ ff=f
- 3604287 · **snill** /snɪl/ · root s=s n=n i=ɪ ll=l

trigram:
- 3604018 · **spass** /spæs/ · root s=s p=p a=æ ss=s
- 3604158 · **pass** /pʰæs/ · root p=p a=æ ss=s
- 3604159 · **hick·s** /hɪks/ · root h=h i=ɪ ck=k
- 3604287 · **snill** /snɪl/ · root s=s n=n i=ɪ ll=l
- 3604432 · **mock·s** /mɑks/ · root m=m o=ɑ ck=k

dictionary:
- **all**  · root a=ɔ ll=l
- **ass**  · root a=æ ss=s
- **back**  · root b=b a=æ ck=k
- **ball**  · root b=b a=ɔ ll=l
- **bass**  · root b=b a=æ ss=s

### doubling:medial-onset

Rules: `selection doubling`, `medialOnsetDoubling`, `#517`. Inside the root, after a stressed open syllable with /æ ɛ ɪ ʌ/ written with one vowel letter, a single onset /b d f g l m n p s t/: share doubled (`letter`, `happy`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 834 / 6112 (13.65%) | 1574 / 6101 (25.80%) | 988 / 3073 (32.15%) |

legacy:
- 3604052 · **rallant** /ˈræ.lənt/ · root r=r a=æ ll=l a=ə n=n t=t
- 3604154 · **cremmat** /ˈkʰrɛ.mət/ · root c=k r=r e=ɛ mm=m a=ə t=t
- 3604160 · **iddurfal·s** /ˈɪ.dɚ.fəlz/ · root i=ɪ dd=d ur=ɚ f=f a=ə l=l
- 3604162 · **mummife** /ˈmʌ.mɪv/ · root m=m u=ʌ mm=m i=ɪ f=v e=∅
- 3604182 · **hatting** /ˈhæ.tɪŋ/ · root h=h a=æ tt=t i=ɪ ng=ŋ

trigram:
- 3604011 · **icadder** /ˌaɪˈkʰæ.dɚ/ · root i=aɪ c=k a=æ dd=d er=ɚ
- 3604059 · **illilereating** /ˈɪ.lə.li:ˌri:.tɪŋ/ · root i=ɪ ll=l i=ə l=l e=i: r=r ea=i: t=t i=ɪ ng=ŋ
- 3604111 · **meddar·s** /ˈmɛ.dɚz/ · root m=m e=ɛ dd=d ar=ɚ
- 3604136 · **gribatty** /grəˈbæ.ti:/ · root g=g r=r i=ɪ b=b a=æ tt=t y=i:
- 3604162 · **mummive** /ˈmʌ.mɪv/ · root m=m u=ʌ mm=m i=ɪ ve=v

dictionary:
- **abbey**  · root a=æ bb=b ey=i:
- **abbot**  · root a=æ bb=b o=ə t=t
- **accessible**  · root a=æ c=k c=s e=ɛ ss=s i=ə b=b le=ə+l
- **accessorize**  · root a=æ c=k c=s e=ɛ ss=s or=ɚ i=aɪ ze=z
- **accessory**  · root a=æ c=k c=s e=ɛ ss=s or=ɚ y=i:

### doubling:medial-closure

Rules: `medialClosureSpelling`. Same sites with /k tʃ dʒ/: share written `ck`, `tch` or `dg(e)` (`jacket`, `kitchen`, `budget`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 209 / 1150 (18.17%) | 299 / 1143 (26.16%) | 149 / 407 (36.6%) |

legacy:
- 3604066 · **vickast** /ˈvɪ.kʰəst/ · root v=v i=ɪ ck=k a=ə s=s t=t
- 3604431 · **batcher** /ˈbæ.tʃɚ/ · root b=b a=æ tch=tʃ er=ɚ
- 3604657 · **gickes** /ˈdʒɪ.kəs/ · root g=dʒ i=ɪ ck=k e=ə s=s
- 3604919 · **un·ditchuty** /ˌʌnˈdɪ.tʃə.ti:/ · root d=d i=ɪ tch=tʃ u=ə t=t y=i:
- 3605323 · **itcherts·er** /ˈɪ.tʃɚts.ɚ/ · root i=ɪ tch=tʃ er=ɚ t=t s=s

trigram:
- 3604090 · **ankicklanyonnulel** /ˈæŋˌkʰɪ.kʰə.lən.jən.jə.ləl/ · root a=æ n=ŋ k=k i=ɪ ck=k l=ə+l a=ə n=n y=j o=ə nn=n u=j+ə l=l e=ə l=l
- 3604431 · **batcher** /ˈbæ.tʃɚ/ · root b=b a=æ tch=tʃ er=ɚ
- 3604480 · **chickey** /ˌtʃɪˈkʰi:/ · root ch=tʃ i=ɪ ck=k ey=i:
- 3604919 · **un·ditchety** /ˌʌnˈdɪ.tʃə.ti:/ · root d=d i=ɪ tch=tʃ e=ə t=t y=i:
- 3605137 · **catcherst** /ˈkʰæ.tʃɚst/ · root c=k a=æ tch=tʃ er=ɚ s=s t=t

dictionary:
- **apparatchik**  · root a=æ pp=p ar=ɚ a=æ tch=tʃ i=ɪ k=k
- **backache**  · root b=b a=æ ck=k a=eɪ che=k
- **backup**  · root b=b a=æ ck=k u=ʌ p=p
- **beckon**  · root b=b e=ɛ ck=k o=ə n=n
- **betcha**  · root b=b e=ɛ tch=tʃ a=ə

### doubling:after-vowel-group

Rules: `doubling: neverDoubleAfter ea, nucleus-ends-consonant-letter`. A doubled consonant group (`tt`, `ss`, `ck`, …) right after a vowel group of two or more letters (`headd`, `fairr`, `burrn`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 2 / 50000 (0.00%) | 74 / 50000 (0.15%) | 23 / 20848 (0.11%) |

legacy:
- 3623754 · **samurell** /ˌsæˈmɚl/ · root s=s a=æ m=m ure=ɚ ll=l
- 3631139 · **donurell·est** /dʌˈnɚl.əst/ · root d=d o=ʌ n=n ure=ɚ ll=l

trigram:
- 3604714 · **soutterld** /ˈsu.tɚld/ · root s=s ou=u tt=t er=ɚ l=l d=d
- 3604758 · **fluockoff** /ˈflʊˌkʰɔf/ · root f=f l=l uo=ʊ ck=k o=ɔ ff=f
- 3604781 · **re·akitschress·es** /ˌrɪ.əˈkʰɪ.tʃɚs.ɪz/ · root a=ə k=k i=ɪ tsch=tʃ re=ɚ ss=s
- 3605144 · **outteshare** /ˈu.tʰeɪˌʃɛr/ · root ou=u tt=t e=eɪ sh=ʃ a=ɛ re=r
- 3605282 · **owbexcess** /ˈəʊ.bɛk.sɪs/ · root ow=əʊ b=b e=ɛ x=k+s ce=ɛ ss=s

dictionary:
- **abscess**  · root a=æ b=b s=s ce=ɛ ss=s
- **autoimmune**  · root au=ɔ t=t oi=ɔɪ mm=m u=j+u ne=n
- **caisson**  · root c=k ai=eɪ ss=s o=ə n=n
- **croissant**  · root c=k r=w oi=ɑ ss=s a=ɑ n=n t=t
- **cruelly**  · root c=k r=r ue=u ll=l y=i:

### doubling:two-or-more

Rules: `doubling maxPerWord 1`. Root has two or more doubled consonant groups (`ll`, `ss`, `ck`, `tt`, …): `committee`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 24 / 50000 (0.05%) | 334 / 50000 (0.67%) | 133 / 20848 (0.64%) |

legacy:
- 3604341 · **tiffisatch** /tʰəˈfɪʒ.ətʃ/ · root t=t i=ɪ ff=f i=ɪ s=ʒ a=ə tch=tʃ
- 3606065 · **tettitch** /ˈtʰɛ.tɪtʃ/ · root t=t e=ɛ tt=t i=ɪ tch=tʃ
- 3606070 · **re·iggerdg·er** /ˌrɪˈɪ.gɚdʒ.ɚ/ · root i=ɪ gg=g er=ɚ dge=dʒ
- 3606330 · **ikellicadge** /ə.kʰəˈlɪ.kʰədʒ/ · root i=ɪ k=k e=ə ll=l i=ɪ c=k a=ə dge=dʒ
- 3607163 · **iddidge·ment** /ˈɪ.dɪdʒ.mənt/ · root i=ɪ dd=d i=ɪ dge=dʒ

trigram:
- 3604090 · **ankicklanyonnulel** /ˈæŋˌkʰɪ.kʰə.lən.jən.jə.ləl/ · root a=æ n=ŋ k=k i=ɪ ck=k l=ə+l a=ə n=n y=j o=ə nn=n u=j+ə l=l e=ə l=l
- 3604184 · **lappettal** /ˌlæˈpʰɛ.təl/ · root l=l a=æ pp=p e=ɛ tt=t a=ə l=l
- 3604238 · **in·illarbsell** /ˌɪn.ɪˈlɚbˌsɛl/ · root i=ɪ ll=l ar=ɚ b=b s=s e=ɛ ll=l
- 3604298 · **collemmip** /kʰəˈlɛ.mɪp/ · root c=k o=ə ll=l e=ɛ mm=m i=ɪ p=p
- 3604321 · **dis·hullshill·ive** /ˌdɪsˌhʌlˈʃɪl.ɪv/ · root h=h u=ʌ ll=l sh=ʃ i=ɪ ll=l

dictionary:
- **accommodate**  · root a=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ te=t
- **accommodation**  · root a=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ ti=ʃ o=ə n=n
- **acknowledge**  · root a=æ ck=k n=n ow=ɑ l=l e=ɪ dge=dʒ
- **address**  · root a=æ dd=d r=r e=ɛ ss=s
- **addressable**  · root a=ə dd=d r=r e=ɛ ss=s a=ə b=b le=ə+l

### doubling:final-bdg

Rules: `doubling neverDoubleFinal b d g`. Root ends in `bb`, `dd` or `gg`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 11 / 50000 (0.02%) | 4 / 20848 (0.02%) |

trigram:
- 3622477 · **stodd** /stɑd/ · root s=s t=t o=ɑ dd=d
- 3624982 · **in·dughasebegg** /ˌɪnˈdʌˌgeɪs.bɪg/ · root d=d u=ʌ gh=g a=eɪ se=s b=b e=ɛ gg=g
- 3625016 · **braddadd** /ˈbræˌdæd/ · root b=b r=r a=æ dd=d a=æ dd=d
- 3625445 · **orntodd·ly** /ˈɔrnˌtʰɑd.li:/ · root o=ɔ r=r n=n t=t o=ɑ dd=d
- 3625921 · **regg·ed** /rɛgd/ · root r=r e=ɛ gg=g

dictionary:
- **add**  · root a=æ dd=d
- **ebb**  · root e=ɛ bb=b
- **egg**  · root e=ɛ gg=g
- **odd**  · root o=ɑ dd=d

### doubling:before-consonant

Rules: `doubling coda-before-consonant guard`. A doubled consonant letter pair followed by another consonant letter inside the root (`nnt`, `lld`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 4 / 50000 (0.01%) | 553 / 50000 (1.11%) | 431 / 20848 (2.07%) |

legacy:
- 3623386 · **dizzre** /dəˈzɚ/ · root d=d i=ɪ zz=z re=ɚ
- 3635303 · **iffre** /əˈfɚ/ · root i=ɪ ff=f re=ɚ
- 3638129 · **gemmwans·ed** /gɛˈmɪ.wənst/ · root g=g e=ɛ mm=m w=ɪ+w a=ə n=n s=s
- 3645890 · **ittyecherst** /ɪˈtʰɪ.jə.tʃɚst/ · root i=ɪ tt=t y=ɪ+j e=ə ch=tʃ er=ɚ s=s t=t

trigram:
- 3604054 · **hunattramic·s** /ˈhʌ.næ.tʰrə.mɪks/ · root h=h u=ʌ n=n a=æ tt=t r=r a=ə m=m i=ɪ c=k
- 3604114 · **cellpholgo·ing** /tʃɛlˈfəʊl.gəʊ.ɪŋ/ · root c=tʃ e=ɛ ll=l ph=f o=əʊ l=l g=g o=əʊ
- 3604132 · **in·guerrma·ed** /ˌɪnˈgɚ.məd/ · root g=g uerr=ɚ m=m a=ə
- 3604210 · **rollsha** /ˈrəʊl.ʃə/ · root r=r o=əʊ ll=l sh=ʃ a=ə
- 3604320 · **resstic** /ˈrɛˌstɪk/ · root r=r e=ɛ ss=s t=t i=ɪ c=k

dictionary:
- **abbreviate**  · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ te=t
- **abbreviation**  · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ ti=ʃ o=ə n=n
- **acclaim**  · root a=ə cc=k l=l ai=eɪ m=m
- **acclamation**  · root a=æ cc=k l=l a=ə m=m a=eɪ ti=ʃ o=ə n=n
- **acclimate**  · root a=æ cc=k l=l i=ə m=m a=eɪ te=t

## Spelling budgets

### budget:vowel-run-root

Rules: `maxVowelLetters 2`, `spellingBudget:respell`. Three or more vowel letters in a row in the root (a e i o u; y not counted).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 88 / 50000 (0.18%) | 377 / 50000 (0.75%) | 267 / 20848 (1.28%) |

legacy:
- 3604068 · **queaberd·ed** /ˈkʰwi:.bɚd.ɪd/ · root qu=k+w ea=i: b=b er=ɚ d=d
- 3604140 · **paueg·es** /ˈpʰɑdʒ.ɪz/ · root p=p aue=ɑ ge=dʒ
- 3604957 · **quoos·es** /ˈkʰwus.əz/ · root qu=k+w oo=u s=s
- 3605374 · **quait·ed** /ˈkʰweɪt.ɪd/ · root qu=k+w ai=eɪ t=t
- 3605713 · **ongueal·er** /ˈɔŋˌi:l.ɚ/ · root o=ɔ ng=ŋ u=∅ ea=i: l=l

trigram:
- 3604113 · **typaciout·ing** /ˈtaɪˌpʰeɪ.ʃət.ɪŋ/ · root t=t y=aɪ p=p a=eɪ ci=ʃ ou=ɪ t=t
- 3604128 · **pasonsectious** /ˈpʰeɪ.sən.sɛk.ʃəs/ · root p=p a=eɪ s=s o=ə n=n s=s e=ɛ c=k ti=ʃ ou=ə s=s
- 3604183 · **itingizatious** /ˈɪ.tʰən.dʒə.zeɪ.ʃəs/ · root i=ɪ t=t i=ə n=n g=dʒ i=ə z=z a=eɪ ti=ʃ ou=ə s=s
- 3604186 · **cogoatoltertious** /kʰəˈgəʊˌtʰɔl.tʰɚ.ʃəs/ · root c=k o=ə g=g oa=əʊ t=t o=ɔ l=l t=t er=ɚ ti=ʃ ou=ə s=s
- 3604189 · **queer·s** /kʰwɪrz/ · root q=k u=w ee=ɪ r=r

dictionary:
- **acquaint**  · root a=ə c=k qu=w ai=eɪ n=n t=t
- **acquaintance**  · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s
- **acquaintanceship**  · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s sh=ʃ i=ɪ p=p
- **acquiesce**  · root a=æ c=k qu=w i=i: e=ɛ sce=s
- **acquiescence**  · root a=æ c=k qu=w i=i: e=ɛ s=s ce=ə n=n ce=s

### budget:consonant-run-root

Rules: `maxConsonantLetters 4`, `maxConsonantGraphemes 4`, `spellingBudget:respell`. Five or more consonant letters in a row in the root.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 53 / 50000 (0.11%) | 362 / 50000 (0.72%) | 159 / 20848 (0.76%) |

legacy:
- 3604615 · **swurthli·al** /swɚθˈli:.əl/ · root s=s w=w ur=ɚ th=θ l=l y=i:
- 3606705 · **rowlbly** /ˈrəʊl.bli:/ · root r=r ow=əʊ l=l b=b l=l y=i:
- 3606798 · **etterthwy** /ɪˈtʰɚθ.wi:/ · root e=ɛ tt=t er=ɚ th=θ w=w y=i:
- 3606896 · **cerstry·ing** /ˈsɚ.stri:.ɪŋ/ · root c=s er=ɚ s=s t=t r=r y=i:
- 3608070 · **inchcrant·ed** /ˈɪntʃ.kʰrənt.əd/ · root i=ɪ n=n ch=tʃ c=k r=r a=ə n=n t=t

trigram:
- 3604552 · **out·rhythe** /ˈaʊtˌrɪ.ðə/ · root rh=r y=ɪ th=ð e=ə
- 3604595 · **spynth·ed** /spaɪnθt/ · root s=s p=p y=aɪ n=n th=θ
- 3604608 · **memphyrvard** /ˈmɛm.fɚ.vɚd/ · root m=m e=ɛ m=m ph=f yr=ɚ v=v ar=ɚ d=d
- 3604615 · **sworthli·al** /swɚθˈli:.əl/ · root s=s w=w or=ɚ th=θ l=l y=i:
- 3604673 · **hespyrd·able** /həˈspi:rd.ə.bəl/ · root h=h e=ə s=s p=p y=i: r=r d=d

dictionary:
- **amethyst**  · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- **angstrom**  · root a=æ ng=ŋ s=s t=t r=r o=ə m=m
- **apocryphal**  · root a=ə p=p o=ɑ c=k r=r y=ə ph=f a=ə l=l
- **arrhythmia**  · root arrh=ɚ y=ɪ th=ð m=m i=i: a=ə
- **asphyxiate**  · root a=æ s=s ph=f y=ɪ x=k+s i=i: a=eɪ te=t

### budget:final-consonants-root

Rules: `maxFinalConsonantLetters 3`. Four or more consonant letters at the end of the root.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 284 / 50000 (0.57%) | 398 / 50000 (0.80%) | 205 / 20848 (0.98%) |

legacy:
- 3604463 · **imontry** /ˈɪ.mən.tʰri:/ · root i=ɪ m=m o=ə n=n t=t r=r y=i:
- 3604523 · **sponsty** /ˈspɑnˌsti:/ · root s=s p=p o=ɑ n=n s=s t=t y=i:
- 3604615 · **swurthli·al** /swɚθˈli:.əl/ · root s=s w=w ur=ɚ th=θ l=l y=i:
- 3604637 · **inspi·es** /ˈɪn.spaɪz/ · root i=ɪ n=n s=s p=p y=aɪ
- 3604966 · **yathny·ing** /jəθˈni:.ɪŋ/ · root y=j a=ə th=θ n=n y=i:

trigram:
- 3604086 · **layrtz** /leɪrts/ · root l=l ay=eɪ r=r t=t z=s
- 3604463 · **imantry** /ˈɪ.mən.tʰri:/ · root i=ɪ m=m a=ə n=n t=t r=r y=i:
- 3604513 · **highfighty** /ˈhaɪ.faɪˌtʰi:/ · root h=h igh=aɪ f=f igh=aɪ t=t y=i:
- 3604523 · **sponsty** /ˈspɑnˌsti:/ · root s=s p=p o=ɑ n=n s=s t=t y=i:
- 3604595 · **spynth·ed** /spaɪnθt/ · root s=s p=p y=aɪ n=n th=θ

dictionary:
- **abyss**  · root a=ə b=b y=ɪ ss=s
- **airworthy**  · root ai=ɛ r=r w=w or=ɚ th=ð y=i:
- **almighty**  · root a=ɔ l=l m=m igh=aɪ t=t y=i:
- **amethyst**  · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- **analyst**  · root a=æ n=n a=ə l=l y=ɪ s=s t=t

### budget:vowel-run-word

Rules: `(join) no rule`. Three or more vowel letters in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 200 / 50000 (0.40%) | 634 / 50000 (1.27%) | – |

legacy:
- 3604068 · **queaberd·ed** /ˈkʰwi:.bɚd.ɪd/ · root qu=k+w ea=i: b=b er=ɚ d=d
- 3604140 · **paueg·es** /ˈpʰɑdʒ.ɪz/ · root p=p aue=ɑ ge=dʒ
- 3604687 · **ste·ous** /ˈsti:.əs/ · root s=s t=t ee=i:
- 3604957 · **quoos·es** /ˈkʰwus.əz/ · root qu=k+w oo=u s=s
- 3605280 · **droo·ing** /ˈdru.ɪŋ/ · root d=d r=r oo=u

trigram:
- 3604008 · **miatursia·ing** /məˈtʃɚʒ.ə.ɪŋ/ · root m=m i=ɪ at=tʃ ur=ɚ si=ʒ a=ə
- 3604017 · **nocia·ed** /ˈnəʊ.ʃəd/ · root n=n o=əʊ ci=ʃ a=ə
- 3604113 · **typaciout·ing** /ˈtaɪˌpʰeɪ.ʃət.ɪŋ/ · root t=t y=aɪ p=p a=eɪ ci=ʃ ou=ɪ t=t
- 3604128 · **pasonsectious** /ˈpʰeɪ.sən.sɛk.ʃəs/ · root p=p a=eɪ s=s o=ə n=n s=s e=ɛ c=k ti=ʃ ou=ə s=s
- 3604183 · **itingizatious** /ˈɪ.tʰən.dʒə.zeɪ.ʃəs/ · root i=ɪ t=t i=ə n=n g=dʒ i=ə z=z a=eɪ ti=ʃ ou=ə s=s

### budget:consonant-run-word

Rules: `consonant-letter cap at the join`. Five or more consonant letters in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 69 / 50000 (0.14%) | 409 / 50000 (0.82%) | – |

legacy:
- 3604704 · **ithorth·ly** /ˈɪ.ðɚθ.li:/ · root i=ɪ th=ð or=ɚ th=θ
- 3605645 · **ovankth·s** /ˈəʊ.vəŋkθs/ · root o=əʊ v=v a=ə nk=ŋ+k th=θ
- 3606008 · **itleight·ly** /ˈɪt.leɪt.li:/ · root i=ɪ t=t l=l eigh=eɪ t=t
- 3606705 · **rowlbly** /ˈrəʊl.bli:/ · root r=r ow=əʊ l=l b=b l=l y=i:
- 3606798 · **etterthwy** /ɪˈtʰɚθ.wi:/ · root e=ɛ tt=t er=ɚ th=θ w=w y=i:

trigram:
- 3604552 · **out·rhythe** /ˈaʊtˌrɪ.ðə/ · root rh=r y=ɪ th=ð e=ə
- 3604595 · **spynth·ed** /spaɪnθt/ · root s=s p=p y=aɪ n=n th=θ
- 3604608 · **memphyrvard** /ˈmɛm.fɚ.vɚd/ · root m=m e=ɛ m=m ph=f yr=ɚ v=v ar=ɚ d=d
- 3604673 · **hespyrd·able** /həˈspi:rd.ə.bəl/ · root h=h e=ə s=s p=p y=i: r=r d=d
- 3604693 · **synchiver** /ˈsɪŋ.kʰɪ.vɚ/ · root s=s y=ɪ n=ŋ ch=k i=ɪ v=v er=ɚ

## Junction and letter repairs

### junction:lost-sound

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`, `iw-to-w`, `uw-to-w`, `iy-to-y`. A root sound left with no letters of its own (a deleted vowel or consonant).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 193 / 50000 (0.39%) | 0 / 50000 (0.00%) | – |

legacy:
- 3604089 · **ammerikilan** /əˈmɛ.rɪkˌsɪ.lən/ · root a=ə mm=m e=ɛ r=r i=ɪ k=k i=ɪ l=l a=ə n=n
- 3604362 · **ecaintid** /ˈɛkˌseɪn.tʰɪd/ · root e=ɛ c=k ai=eɪ n=n t=t i=ɪ d=d
- 3604596 · **mecking·ed** /ˈmɛk.sɪŋd/ · root m=m e=ɛ ck=k i=ɪ ng=ŋ
- 3604694 · **flacki·es** /fləkˈsaɪz/ · root f=f l=l a=æ ck=k y=aɪ
- 3605066 · **reckinfre·ly** /ˈrɛk.sən.fɚ.li:/ · root r=r e=ɛ ck=k i=ɪ n=n f=f re=ɚ

### junction:same-letter-two-sounds

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`. Two adjacent letter groups for different sounds where the first ends with the letter the second starts with (`c·c` /k s/ as in `accent`, `e·e`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 5 / 50000 (0.01%) | 146 / 50000 (0.29%) | 94 / 20848 (0.45%) |

legacy:
- 3614644 · **coregeen·ed** /ˈkʰɔˌri:ʒ.i:nd/ · root c=k o=ɔ r=r e=i: ge=ʒ e=i: n=n
- 3623916 · **prankcenyi·ed** /ˈpʰræŋk.sɪnˌjaɪd/ · root p=p r=r a=æ n=ŋ k=k c=s e=ɛ n=n y=j y=aɪ
- 3638514 · **nirgeet** /ˈnɚʒˌi:t/ · root n=n ir=ɚ ge=ʒ e=i: t=t
- 3645322 · **need·ed** /ˈni:d.əd/ · root n=n e=i: ed=d e=∅
- 3648683 · **dudeede** /ˌdʌˈdi:d/ · root d=d u=ʌ d=d e=i: ed=d e=∅

trigram:
- 3604041 · **bunccent** /ˈbʌŋkˌsɛnt/ · root b=b u=ʌ n=ŋ c=k c=s e=ɛ n=n t=t
- 3605243 · **fillaziise** /fɪˈleɪʒˌaɪz/ · root f=f i=ɪ ll=l a=eɪ zi=ʒ i=aɪ se=z
- 3605271 · **grecceld** /ˈgrɛk.səld/ · root g=g r=r e=ɛ c=k c=s e=ə l=l d=d
- 3605385 · **vaccerd·s** /ˈvæk.sɚdz/ · root v=v a=æ c=k c=s er=ɚ d=d
- 3605668 · **glowwaim·s** /ˈglaʊ.weɪmz/ · root g=g l=l ow=aʊ w=w ai=eɪ m=m

dictionary:
- **accede**  · root a=æ c=k c=s e=i: de=d
- **accelerate**  · root a=æ c=k c=s e=ɛ l=l er=ɚ a=eɪ te=t
- **acceleration**  · root a=æ c=k c=s e=ɛ l=l er=ɚ a=eɪ ti=ʃ o=ə n=n
- **accelerator**  · root a=æ c=k c=s e=ɛ l=l er=ɚ a=eɪ t=t or=ɚ
- **accent**  · root a=ə c=k c=s e=ɛ n=n t=t

### junction:tripled-letter

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`. The same letter three times in a row in the root (`birgeeer`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 50000 (0.00%) | 1 / 50000 (0.00%) | 0 / 20848 (0.00%) |

trigram:
- 3646056 · **cotttion·ing** /ˈkʰɑt.ʃən.ɪŋ/ · root c=k o=ɑ tt=t ti=ʃ o=ə n=n

### junction:false-digraph-h

Rules: `(none today)`, `#514`. A consonant group ending in s, c, t, p or g, then an `h` group for /h/: the pair reads as `sh`, `ch`, `th`, `ph`, `gh` (`wosheek` /wɑz.hi:k/).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 121 / 50000 (0.24%) | 87 / 50000 (0.17%) | 52 / 20848 (0.25%) |

legacy:
- 3604542 · **grothowl·ing** /ˈgrʌt.haʊl.ɪŋ/ · root g=g r=r o=ʌ t=t h=h ow=aʊ l=l
- 3605149 · **hadmithen·s** /hædˈmɪt.hɪnz/ · root h=h a=æ d=d m=m i=ɪ t=t h=h e=ɛ n=n
- 3605165 · **odishowd** /ˈɔ.dəsˌhaʊd/ · root o=ɔ d=d i=ɪ s=s h=h ow=aʊ d=d
- 3605254 · **tichootha** /ˈtʰɪˌtʃut.hə/ · root t=t i=ɪ ch=tʃ oo=u t=t h=h a=ə
- 3605318 · **ceshiswange** /sɛsˈhɪʒ.wəndʒ/ · root c=s e=ɛ s=s h=h i=ɪ s=ʒ w=w a=ə n=n ge=dʒ

trigram:
- 3604542 · **gruthoul·ing** /ˈgrʌt.haʊl.ɪŋ/ · root g=g r=r u=ʌ t=t h=h ou=aʊ l=l
- 3605149 · **hadmithen·s** /hædˈmɪt.hɪnz/ · root h=h a=æ d=d m=m i=ɪ t=t h=h e=ɛ n=n
- 3605318 · **cesshisuange** /sɛsˈhɪʒ.wəndʒ/ · root c=s e=ɛ ss=s h=h i=ɪ s=ʒ u=w a=ə n=n ge=dʒ
- 3605827 · **aphiber** /ˈæp.hə.bɚ/ · root a=æ p=p h=h i=ə b=b er=ɚ
- 3606127 · **pletha** /ˈpʰlɛt.hə/ · root p=p l=l e=ɛ t=t h=h a=ə

dictionary:
- **adulthood**  · root a=ə d=d u=ʌ l=l t=t h=h oo=ʊ d=d
- **anthill**  · root a=æ n=n t=t h=h i=ɪ ll=l
- **asshole**  · root a=æ ss=s h=h o=əʊ le=l
- **bighearted**  · root b=b i=ɪ g=g h=h ea=ɑ r=r t=t e=ɪ d=d
- **bighorn**  · root b=b i=ɪ g=g h=h o=ɔ r=r n=n

## Joins

### join-fires:y-to-i

Rules: `y-to-i`. Affixed words where `y-to-i` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 582 / 26008 (2.24%) | 488 / 26008 (1.88%) | – |

legacy:
- 3604151 · **thiti·er** /ˈðɪˌtʰi:.ɚ/ · root th=ð i=ɪ t=t y=i:
- 3604225 · **dicarni·es** /ˈdaɪˌkʰɑr.naɪz/ · root d=d i=aɪ c=k a=ɑ r=r n=n y=aɪ
- 3604464 · **cermbegri·es** /ˈsɚm.bəˌgri:z/ · root c=s er=ɚ m=m b=b e=ə g=g r=r y=i:
- 3604471 · **re·coozmi·es** /ˌrɪˈkʰuʒ.mi:z/ · root c=k oo=u z=ʒ m=m y=i:
- 3604615 · **swurthli·al** /swɚθˈli:.əl/ · root s=s w=w ur=ɚ th=θ l=l y=i:

trigram:
- 3604151 · **thiti·er** /ˈðɪˌtʰi:.ɚ/ · root th=ð i=ɪ t=t y=i:
- 3604464 · **sermbegri·es** /ˈsɚm.bəˌgri:z/ · root s=s er=ɚ m=m b=b e=ə g=g r=r y=i:
- 3604471 · **re·cougemi·es** /ˌrɪˈkʰuʒ.mi:z/ · root c=k ou=u ge=ʒ m=m y=i:
- 3604615 · **sworthli·al** /swɚθˈli:.əl/ · root s=s w=w or=ɚ th=θ l=l y=i:
- 3604637 · **inspi·es** /ˈɪn.spaɪz/ · root i=ɪ n=n s=s p=p y=aɪ

### join-fires:suffix-spelled-es

Rules: `suffix-spelled-es`. Affixed words where `suffix-spelled-es` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 307 / 26008 (1.18%) | 270 / 26008 (1.04%) | – |

legacy:
- 3604225 · **dicarni·es** /ˈdaɪˌkʰɑr.naɪz/ · root d=d i=aɪ c=k a=ɑ r=r n=n y=aɪ
- 3604464 · **cermbegri·es** /ˈsɚm.bəˌgri:z/ · root c=s er=ɚ m=m b=b e=ə g=g r=r y=i:
- 3604471 · **re·coozmi·es** /ˌrɪˈkʰuʒ.mi:z/ · root c=k oo=u z=ʒ m=m y=i:
- 3604637 · **inspi·es** /ˈɪn.spaɪz/ · root i=ɪ n=n s=s p=p y=aɪ
- 3604694 · **flacki·es** /fləkˈsaɪz/ · root f=f l=l a=æ ck=k y=aɪ

trigram:
- 3604464 · **sermbegri·es** /ˈsɚm.bəˌgri:z/ · root s=s er=ɚ m=m b=b e=ə g=g r=r y=i:
- 3604471 · **re·cougemi·es** /ˌrɪˈkʰuʒ.mi:z/ · root c=k ou=u ge=ʒ m=m y=i:
- 3604637 · **inspi·es** /ˈɪn.spaɪz/ · root i=ɪ n=n s=s p=p y=aɪ
- 3604774 · **perbi·es** /pʰɚˈbaɪz/ · root p=p er=ɚ b=b y=aɪ
- 3604872 · **denongi·es** /ˈdɛ.nɔŋ.i:z/ · root d=d e=ɛ n=n o=ɔ ng=ŋ y=i:

### join-fires:drop-silent-e:final-e

Rules: `drop-silent-e:final-e`. Affixed words where `drop-silent-e:final-e` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 2500 / 26008 (9.61%) | 2896 / 26008 (11.14%) | – |

legacy:
- 3604025 · **ivur·ed** /ˈɪ.vɚd/ · root i=ɪ v=v ure=ɚ
- 3604037 · **cat·ed** /ˈkʰeɪt.ɪd/ · root c=k a=eɪ t=t e=∅
- 3604056 · **kigast·ing** /ˈkʰaɪ.geɪst.ɪŋ/ · root k=k i=aɪ g=g a=eɪ s=s t=t e=∅
- 3604082 · **yud·ed** /ˈjud.ɪd/ · root y=j u=u d=d e=∅
- 3604119 · **ishag·ing** /ɪˈʃɑdʒ.ɪŋ/ · root i=ɪ sh=ʃ a=ɑ ge=dʒ

trigram:
- 3604027 · **insad·ing** /ˈɪnˌseɪd.ɪŋ/ · root i=ɪ n=n s=s a=eɪ de=d
- 3604037 · **cat·ed** /ˈkʰeɪt.ɪd/ · root c=k a=eɪ te=t
- 3604119 · **issag·ing** /ɪˈʃɑdʒ.ɪŋ/ · root i=ɪ ss=ʃ a=ɑ ge=dʒ
- 3604155 · **plaiderat·ing** /ˈplæ.dɪ.reɪt.ɪŋ/ · root p=p l=l ai=æ d=d e=ɛ r=r a=eɪ te=t
- 3604168 · **von·al** /ˈvəʊn.əl/ · root v=v o=əʊ ne=n

### join-fires:drop-silent-e:closed

Rules: `drop-silent-e:closed`. Affixed words where `drop-silent-e:closed` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 519 / 26008 (2.00%) | 791 / 26008 (3.04%) | – |

legacy:
- 3604010 · **dang·es** /ˈdeɪndʒ.əz/ · root d=d a=eɪ n=n ge=dʒ
- 3604091 · **bris·es** /ˈbraɪz.əz/ · root b=b r=r i=aɪ s=z e=∅
- 3604140 · **paueg·es** /ˈpʰɑdʒ.ɪz/ · root p=p aue=ɑ ge=dʒ
- 3604347 · **chag·es** /ˈtʃɑdʒ.ɪz/ · root ch=tʃ a=ɑ ge=dʒ
- 3604446 · **achag·es** /æˈkʰeɪdʒ.ɪz/ · root a=æ ch=k age=eɪ+dʒ

trigram:
- 3604010 · **dang·es** /ˈdeɪndʒ.əz/ · root d=d a=eɪ n=n ge=dʒ
- 3604091 · **briz·es** /ˈbraɪz.əz/ · root b=b r=r i=aɪ ze=z
- 3604140 · **podg·es** /ˈpʰɑdʒ.ɪz/ · root p=p o=ɑ dge=dʒ
- 3604347 · **chodg·es** /ˈtʃɑdʒ.ɪz/ · root ch=tʃ o=ɑ dge=dʒ
- 3604372 · **out·flightenc·es** /ˈaʊtˌflaɪ.tʰəns.ɪz/ · root f=f l=l igh=aɪ t=t e=ə n=n ce=s

### join-fires:double-consonant

Rules: `double-consonant`. Affixed words where `double-consonant` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 610 / 26008 (2.35%) | 620 / 26008 (2.38%) | – |

legacy:
- 3604046 · **bantann·ing** /ˈbænˌtʰæn.ɪŋ/ · root b=b a=æ n=n t=t a=æ n=n
- 3604070 · **cocerr·ing** /kʰəˈsɚ.ɪŋ/ · root c=k o=ə c=s er=ɚ
- 3604076 · **pratt·ing** /ˈpʰræt.ɪŋ/ · root p=p r=r a=æ t=t
- 3604078 · **cendsminn·ing** /ˈsɛndˌsmɪn.ɪŋ/ · root c=s e=ɛ n=n d=d s=s m=m i=ɪ n=n
- 3604167 · **dieperr·ed** /ˈdaɪˌpʰɛrd/ · root d=d ie=aɪ p=p e=ɛ r=r

trigram:
- 3604046 · **bantann·ing** /ˈbænˌtʰæn.ɪŋ/ · root b=b a=æ n=n t=t a=æ n=n
- 3604070 · **cusorr·ing** /kʰəˈsɚ.ɪŋ/ · root c=k u=ə s=s or=ɚ
- 3604076 · **pratt·ing** /ˈpʰræt.ɪŋ/ · root p=p r=r a=æ t=t
- 3604078 · **cendsmenn·ing** /ˈsɛndˌsmɪn.ɪŋ/ · root c=s e=ɛ n=n d=d s=s m=m e=ɪ n=n
- 3604167 · **diperr·ed** /ˈdaɪˌpʰɛrd/ · root d=d i=aɪ p=p e=ɛ r=r

### join-fires:double-voiceless-s

Rules: `double-voiceless-s`. Affixed words where `double-voiceless-s` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 21 / 26008 (0.08%) | 36 / 26008 (0.14%) | – |

legacy:
- 3605846 · **bransbodoss·ed** /ˌbrænz.bəˈdɔst/ · root b=b r=r a=æ n=n s=z b=b o=ə d=d o=ɔ s=s
- 3606512 · **cress·ing** /ˈkʰrɛs.ɪŋ/ · root c=k r=r e=ɛ s=s
- 3615693 · **corposs·ing** /ˈkʰɔrˌpʰɔs.ɪŋ/ · root c=k o=ɔ r=r p=p o=ɔ s=s
- 3616091 · **addunsess·ed** /əˈdʌnˌsɛst/ · root a=ə dd=d u=ʌ n=n s=s e=ɛ s=s
- 3620759 · **soffess·ed** /ˌsʌˈfɛst/ · root s=s o=ʌ ff=f e=ɛ s=s

trigram:
- 3608711 · **fintess·ing** /ˈfɪnˌtʰɛs.ɪŋ/ · root f=f i=ɪ n=n t=t e=ɛ s=s
- 3609399 · **stess·ing** /ˈstɛs.ɪŋ/ · root s=s t=t e=ɛ s=s
- 3611908 · **blandruss·ing** /ˈblænˌdrʌs.ɪŋ/ · root b=b l=l a=æ n=n d=d r=r u=ʌ s=s
- 3612436 · **huss·ing** /ˈhʌs.ɪŋ/ · root h=h u=ʌ s=s
- 3615693 · **corposs·ing** /ˈkʰɔrˌpʰɔs.ɪŋ/ · root c=k o=ɔ r=r p=p o=ɔ s=s

### join-fires:voiced-s-to-zz

Rules: `voiced-s-to-zz`. Affixed words where `voiced-s-to-zz` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 12 / 26008 (0.05%) | 6 / 26008 (0.02%) | – |

legacy:
- 3604085 · **dicidizz·es** /ˈdɪ.saɪˌdɪz.əz/ · root d=d i=ɪ c=s i=aɪ d=d i=ɪ s=z
- 3615331 · **lugizz·ed** /ˌluˈdʒɪzd/ · root l=l u=u g=dʒ i=ɪ s=z
- 3621169 · **lepcizz·ing** /ˈlɛpˌsɪz.ɪŋ/ · root l=l e=ɛ p=p c=s i=ɪ s=z
- 3630748 · **chillizz·ed** /ˈtʃɪˌlɪzd/ · root ch=tʃ i=ɪ ll=l i=ɪ s=z
- 3633742 · **sprozz·ed** /sprʌzd/ · root s=s p=p r=r o=ʌ s=z

trigram:
- 3604085 · **decidizz·es** /ˈdɪ.saɪˌdɪz.əz/ · root d=d e=ɪ c=s i=aɪ d=d i=ɪ s=z
- 3615331 · **logezz·ed** /ˌluˈdʒɪzd/ · root l=l o=u g=dʒ e=ɪ s=z
- 3637587 · **stershuzz·ed** /stɚˈʃʌzd/ · root s=s t=t er=ɚ sh=ʃ u=ʌ s=z
- 3638061 · **gralehozz·es** /ˌgrælˈhɔz.ɪz/ · root g=g r=r a=æ le=l h=h o=ɔ s=z
- 3645843 · **saudezz·ed** /ˈsaʊˌdɪzd/ · root s=s au=aʊ d=d e=ɪ s=z

### join-fires:hard-c-to-ck

Rules: `hard-c-to-ck`. Affixed words where `hard-c-to-ck` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 26008 (0.00%) | 156 / 26008 (0.60%) | – |

trigram:
- 3605319 · **heck·ed** /hɛkt/ · root h=h e=ɛ c=k
- 3605900 · **dick·er** /ˈdɪk.ɚ/ · root d=d i=ɪ c=k
- 3605951 · **dack·ing** /ˈdæk.ɪŋ/ · root d=d a=æ c=k
- 3606888 · **slick·er** /ˈslɪk.ɚ/ · root s=s l=l i=ɪ c=k
- 3607115 · **dick·ed** /dɪkt/ · root d=d i=ɪ c=k

### join-fires:unstressed-ic-to-ick

Rules: `unstressed-ic-to-ick`. Affixed words where `unstressed-ic-to-ick` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 26008 (0.00%) | 81 / 26008 (0.31%) | – |

trigram:
- 3604578 · **gamphick·ing** /ˈgæm.fɪk.ɪŋ/ · root g=g a=æ m=m ph=f i=ɪ c=k
- 3605257 · **jintick·er** /ˈdʒɪn.tɪk.ɚ/ · root j=dʒ i=ɪ n=n t=t i=ɪ c=k
- 3605419 · **relainsick·ing** /ˈrɪ.leɪn.sɪk.ɪŋ/ · root r=r e=ɪ l=l ai=eɪ n=n s=s i=ɪ c=k
- 3605982 · **corphick·ed** /ˈkʰɔr.fɪkt/ · root c=k o=ɔ r=r ph=f i=ɪ c=k
- 3606000 · **guardick·ed** /ˈgɑr.dɪkt/ · root gu=g a=ɑ r=r d=d i=ɪ c=k

### join-fires:collapse-triple-letter

Rules: `collapse-triple-letter`. Affixed words where `collapse-triple-letter` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 26008 (0.02%) | 11 / 26008 (0.04%) | – |

legacy:
- 3620282 · **dinsel·ly** /ˈdɪnˌsɛl.li:/ · root d=d i=ɪ n=n s=s e=ɛ ll=l
- 3623311 · **swil·ly** /ˈswɪl.li:/ · root s=s w=w i=ɪ ll=l
- 3634495 · **pre·hel·less** /ˌpʰri:ˈhɛl.ləs/ · root h=h e=ɛ ll=l
- 3644042 · **stal·ly** /ˈstæl.li:/ · root s=s t=t a=æ ll=l
- 3645162 · **bel·ly** /ˈbɛl.li:/ · root b=b e=ɛ ll=l

trigram:
- 3620282 · **dincel·ly** /ˈdɪnˌsɛl.li:/ · root d=d i=ɪ n=n c=s e=ɛ ll=l
- 3623311 · **swil·ly** /ˈswɪl.li:/ · root s=s w=w i=ɪ ll=l
- 3625125 · **bremil·ly** /ˈbrɛ.mɪl.li:/ · root b=b r=r e=ɛ m=m i=ɪ ll=l
- 3626669 · **stal·ly** /ˈstɔl.li:/ · root s=s t=t a=ɔ ll=l
- 3629264 · **trol·less** /ˈtʰrəʊl.ləs/ · root t=t r=r o=əʊ ll=l

### join-fires:ity-velar-softening

Rules: `ity-velar-softening`. Affixed words where `ity-velar-softening` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 10 / 26008 (0.04%) | 10 / 26008 (0.04%) | – |

legacy:
- 3605203 · **gris·ity** /ˈgrɪs.ə.tʰi:/ · root g=g r=r i=ɪ ck=k
- 3605986 · **swas·ity** /ˈswæs.ɪ.ti:/ · root s=s w=w a=æ ck=k
- 3608472 · **phons·ity** /ˈfʌŋs.ɪ.ti:/ · root ph=f o=ʌ n=ŋ k=k
- 3608955 · **ras·ity** /ˈræs.ɪ.ti:/ · root r=r a=æ ck=k
- 3615118 · **tapabzis·ity** /tʰæˌpʰɑbˈzɪs.ɪ.ti:/ · root t=t a=æ p=p a=ɑ b=b z=z i=ɪ c=k

trigram:
- 3605203 · **gris·ity** /ˈgrɪs.ə.tʰi:/ · root g=g r=r i=ɪ c=k
- 3605986 · **swas·ity** /ˈswæs.ɪ.ti:/ · root s=s w=w a=æ ck=k
- 3608472 · **funs·ity** /ˈfʌŋs.ɪ.ti:/ · root f=f u=ʌ n=ŋ k=k
- 3608955 · **ras·ity** /ˈræs.ɪ.ti:/ · root r=r a=æ ck=k
- 3615118 · **tapobsis·ity** /tʰæˌpʰɑbˈzɪs.ɪ.ti:/ · root t=t a=æ p=p o=ɑ b=b s=z i=ɪ c=k

### join-fires:ity-diphthong-flattening

Rules: `ity-diphthong-flattening`. Affixed words where `ity-diphthong-flattening` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 26008 (0.00%) | 1 / 26008 (0.00%) | – |

trigram:
- 3625111 · **gateadlin·ity** /gæˌtʰɛdˈlɪn.ɪ.ti:/ · root g=g a=æ t=t ea=ɛ d=d l=l i=aɪ ne=n

### join-fires:budget-exceeded-cap-skipped

Rules: `budget-exceeded-cap-skipped`. Affixed words where `budget-exceeded-cap-skipped` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 431 / 26008 (1.66%) | 698 / 26008 (2.68%) | – |

legacy:
- 3604068 · **queaberd·ed** /ˈkʰwi:.bɚd.ɪd/ · root qu=k+w ea=i: b=b er=ɚ d=d
- 3604140 · **paueg·es** /ˈpʰɑdʒ.ɪz/ · root p=p aue=ɑ ge=dʒ
- 3604290 · **ileanth·s** /ˌɪˈli:nθs/ · root i=ɪ l=l ea=i: n=n th=θ
- 3604400 · **duhst·s** /dʌsts/ · root d=d uh=ʌ s=s t=t
- 3604488 · **serth·s** /sɚθs/ · root s=s er=ɚ th=θ

trigram:
- 3604008 · **miatursia·ing** /məˈtʃɚʒ.ə.ɪŋ/ · root m=m i=ɪ at=tʃ ur=ɚ si=ʒ a=ə
- 3604017 · **nocia·ed** /ˈnəʊ.ʃəd/ · root n=n o=əʊ ci=ʃ a=ə
- 3604113 · **typaciout·ing** /ˈtaɪˌpʰeɪ.ʃət.ɪŋ/ · root t=t y=aɪ p=p a=eɪ ci=ʃ ou=ɪ t=t
- 3604189 · **queer·s** /kʰwɪrz/ · root q=k u=w ee=ɪ r=r
- 3604248 · **mubou·er** /mʌˈbu.ɚ/ · root m=m u=ʌ b=b ou=u

### join-fires:consonant-letter-cap

Rules: `consonant-letter-cap`. Affixed words where `consonant-letter-cap` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 26008 (0.00%) | 0 / 26008 (0.00%) | – |

### join:e-dropped-from-vowel

Rules: `drop-silent-e:final-e`. The join's drop-e took an e that is part of a vowel's letters (`nakee`+`ed` → `naked`, `sishue`+`ing` → `sishuing`). Groups ending in `re` (`ure`, `ere` for /ɚ/) are left to the next row or left out, since `cured` is English.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 208 / 26008 (0.80%) | 240 / 26008 (0.92%) | – |

legacy:
- 3604333 · **un·recsh·ing** /ˌʌnˈrɛk.ʃə.ɪŋ/ · root r=r e=ɛ c=k sh=ʃ e=ə
- 3604361 · **un·twe·ed** /ˌʌnˈtʰwi:d/ · root t=t w=w ee=i:
- 3604687 · **ste·ous** /ˈsti:.əs/ · root s=s t=t ee=i:
- 3604867 · **bre·ed** /bri:d/ · root b=b r=r ee=i:
- 3605033 · **vercu·ing** /ˈvɚ.kʰu.ɪŋ/ · root v=v er=ɚ c=k ue=u

trigram:
- 3604242 · **chit·ed** /ˈkʰaɪ.tʰeɪd/ · root ch=k i=aɪ t=t e=eɪ
- 3604361 · **un·twe·ed** /ˌʌnˈtʰwi:d/ · root t=t w=w ee=i:
- 3604602 · **earnda·ive** /ɚnˈdeɪ.ɪv/ · root ear=ɚ n=n d=d ae=eɪ
- 3604875 · **subt·ing** /sʌˈtʰeɪ.ɪŋ/ · root s=s ub=ʌ t=t e=eɪ
- 3605250 · **toolch·ed** /ˈtʰul.tʃəd/ · root t=t oo=u l=l ch=tʃ e=ə

### join:e-dropped-from-re

Rules: `drop-silent-e:final-e`, `#549`. The join's drop-e took the e of an `re` group for /ɚ/ after a consonant letter (`mabre`+`ing` → `mabring`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 39 / 26008 (0.15%) | 3 / 26008 (0.01%) | – |

legacy:
- 3605235 · **temr·est** /ˈtʰɛ.mɚ.əst/ · root t=t e=ɛ m=m re=ɚ
- 3605570 · **tatwr·ed** /ˈtʰæ.tʰwɚd/ · root t=t a=æ t=t w=w re=ɚ
- 3607063 · **dincr·ing** /ˈdɪn.sɚ.ɪŋ/ · root d=d i=ɪ n=n c=s re=ɚ
- 3610643 · **ampr·ing** /ˈæm.pɚ.ɪŋ/ · root a=æ m=m p=p re=ɚ
- 3610648 · **retr·ed** /ˈrɛ.tʰɚd/ · root r=r e=ɛ t=t re=ɚ

trigram:
- 3605872 · **rembr·ed** /ˈri:m.bɚd/ · root r=r e=i: m=m b=b re=ɚ
- 3607780 · **thogr·ing** /ˈθɔ.gɚ.ɪŋ/ · root th=θ o=ɔ g=g re=ɚ
- 3630692 · **lacr·ing** /ləˈkʰɚ.ɪŋ/ · root l=l a=ə c=k re=ɚ

### join:soft-ge-before-a-o-u

Rules: `drop-silent-e:final-e`, `#545`, `#504`. The join's drop-e took the e of a `ge`/`dge` group for /dʒ/ (or `ce` for /s/) before a, o or u (`sige`+`al` → `sigal`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 9 / 26008 (0.03%) | 20 / 26008 (0.08%) | – |

legacy:
- 3628688 · **ang·able** /ˈeɪndʒ.ə.bəl/ · root a=eɪ n=n ge=dʒ
- 3629253 · **re·staig·able** /ˌrɪˈsteɪdʒ.ə.bəl/ · root s=s t=t ai=eɪ ge=dʒ
- 3629643 · **fidg·al** /ˈfɪdʒ.əl/ · root f=f i=ɪ dge=dʒ
- 3631039 · **rodg·al** /ˈrʌdʒ.əl/ · root r=r o=ʌ dge=dʒ
- 3638342 · **cuzadg·able** /ˈkʰʌ.zədʒ.ə.bəl/ · root c=k u=ʌ z=z a=ə dge=dʒ

trigram:
- 3604878 · **endenc·able** /ˈɛn.dəns.ə.bəl/ · root e=ɛ n=n d=d e=ə n=n ce=s
- 3606916 · **lierc·ous** /ˈlɪrs.əs/ · root l=l i=ɪ er=r ce=s
- 3615162 · **embidac·able** /ˈɪm.bəˌdeɪs.ə.bəl/ · root e=ɪ m=m b=b i=ə d=d a=eɪ ce=s
- 3620179 · **beavoic·able** /ˈbi:.vɔɪs.ə.bəl/ · root b=b ea=i: v=v oi=ɔɪ ce=s
- 3628688 · **ang·able** /ˈeɪndʒ.ə.bəl/ · root a=eɪ n=n ge=dʒ

### join:silent-e-kept

Rules: `drop-silent-e:closed`. A consonant group ending in a silent e kept before a vowel suffix (`bake`+`ing` left as `bakeing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 26008 (0.00%) | 0 / 26008 (0.00%) | – |

### join:y-left-before-suffix

Rules: `y-to-i`, `silentE:swap (ye)`. Root still ends in consonant + y before a suffix that does not start with i (`gry`+`ed`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 11 / 24886 (0.04%) | 4 / 24886 (0.02%) | – |

legacy:
- 3606970 · **py·er** /ˈpaɪ.ɚ/ · root p=p ye=aɪ
- 3622002 · **midy·al** /ˌmaɪˈdaɪ.əl/ · root m=m i=aɪ d=d ye=aɪ
- 3622441 · **fly·ed** /flaɪd/ · root f=f l=l ye=aɪ
- 3625039 · **fry·ed** /fraɪd/ · root f=f r=r ye=aɪ
- 3634423 · **brady·ed** /brəˈdaɪd/ · root b=b r=r a=ə d=d ye=aɪ

trigram:
- 3622002 · **mydy·al** /ˌmaɪˈdaɪ.əl/ · root m=m y=aɪ d=d ye=aɪ
- 3637305 · **in·ry·ed** /ˌɪnˈraɪd/ · root r=r ye=aɪ
- 3639235 · **dy·ed** /daɪd/ · root d=d ye=aɪ
- 3645334 · **ry·er** /ˈraɪ.ɚ/ · root r=r ye=aɪ

### join:ii

Rules: `y-to-i`, `no-final-i`. Root ends in i and the suffix starts with i (`thrai`+`ing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 17 / 24886 (0.07%) | 47 / 24886 (0.19%) | – |

legacy:
- 3605910 · **showzi·ity** /ˌʃəʊˈzi:.ɪ.ti:/ · root sh=ʃ ow=əʊ z=z ie=i:
- 3607417 · **mi·ing** /ˈmi:.ɪŋ/ · root m=m ie=i:
- 3611899 · **migei·ing** /məʒˈi:.ɪŋ/ · root m=m i=ɪ ge=ʒ ie=i:
- 3616897 · **slashi·ian** /ˌslæˈʃɪ.i:.ən/ · root s=s l=l a=æ sh=ʃ i=ɪ
- 3617858 · **emi·ing** /ɪˈmi:.ɪŋ/ · root e=ɛ m=m ie=i:

trigram:
- 3604966 · **yathni·ing** /jəθˈni:.ɪŋ/ · root y=j a=ə th=θ n=n i=i:
- 3605296 · **faucambi·ing** /fɔˈkʰeɪm.baɪ.ɪŋ/ · root f=f au=ɔ c=k a=eɪ m=m b=b i=aɪ
- 3608413 · **percti·ing** /ˈpʰɚkˌtʰi:.ɪŋ/ · root p=p er=ɚ c=k t=t i=i:
- 3610307 · **curnshi·ing** /ˈkʰɚn.ʃaɪ.ɪŋ/ · root c=k ur=ɚ n=n sh=ʃ i=aɪ
- 3615502 · **perpi·ing** /pʰɚˈpʰi:.ɪŋ/ · root p=p er=ɚ p=p ie=i:

### join:doubled-vowel-group-letter

Rules: `double-consonant`, `double-voiceless-s`, `voiced-s-to-zz`. A join doubling copied the last letter of a vowel group (`wer`+`ing` → `werring`; `ir`, `ur`, `or` for /ɚ/). English does this after stressed /ɚ/ (`stirring`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 53 / 26008 (0.20%) | 49 / 26008 (0.19%) | – |

legacy:
- 3604070 · **cocerr·ing** /kʰəˈsɚ.ɪŋ/ · root c=k o=ə c=s er=ɚ
- 3604269 · **ischurr·ing** /ɪsˈtʃɚ.ɪŋ/ · root i=ɪ s=s ch=tʃ ur=ɚ
- 3604985 · **lesarr·ed** /lɪˈsɚd/ · root l=l e=ɛ s=s ar=ɚ
- 3605211 · **jerr·ed** /dʒɚd/ · root j=dʒ er=ɚ
- 3605780 · **dintorr·ing** /dənˈtʰɚ.ɪŋ/ · root d=d i=ɪ n=n t=t or=ɚ

trigram:
- 3604070 · **cusorr·ing** /kʰəˈsɚ.ɪŋ/ · root c=k u=ə s=s or=ɚ
- 3604985 · **lessorr·ed** /lɪˈsɚd/ · root l=l e=ɛ ss=s or=ɚ
- 3605211 · **gerr·ed** /dʒɚd/ · root g=dʒ er=ɚ
- 3605780 · **denterr·ing** /dənˈtʰɚ.ɪŋ/ · root d=d e=ɪ n=n t=t er=ɚ
- 3607543 · **allerr·ed** /əˈlɚd/ · root a=ə ll=l er=ɚ

### join:doubled-after-group

Rules: `double-consonant`. A join doubling after a vowel written with two or more letters, or inside a consonant group of two or more letters (`colon`+`ed` → `colonned` with `olo`=/ɚ/; `ffe`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 26008 (0.00%) | 3 / 26008 (0.01%) | – |

trigram:
- 3607967 · **honn·ing** /ˈɑn.ɪŋ/ · root ho=ɑ n=n
- 3631998 · **issurell·ed** /ˌɪˈʃɚld/ · root i=ɪ ss=ʃ ure=ɚ l=l
- 3641691 · **glacesedd·ing** /ˈgleɪˌsɛd.ɪŋ/ · root g=g l=l a=eɪ ce=s se=ɛ d=d

### join:tripled-letter

Rules: `collapse-triple-letter`. The same letter three times in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 26008 (0.01%) | 3 / 26008 (0.01%) | – |

legacy:
- 3625577 · **cagoo·ory** /ˌkʰæˈgu.ɔr.i:/ · root c=k a=æ g=g oo=u
- 3628943 · **re·eeld** /ˌrɪˈi:ld/ · root ee=i: l=l d=d
- 3630342 · **scoo·ory** /ˈsku.ɔr.i:/ · root s=s c=k oo=u

trigram:
- 3625577 · **cagoo·ory** /ˌkʰæˈgu.ɔr.i:/ · root c=k a=æ g=g oo=u
- 3630342 · **schoo·ory** /ˈsku.ɔr.i:/ · root s=s ch=k oo=u
- 3646056 · **cotttion·ing** /ˈkʰɑt.ʃən.ɪŋ/ · root c=k o=ɑ tt=t ti=ʃ o=ə n=n

### join:ity-letters-kept

Rules: `ity-velar-softening`, `ity-diphthong-flattening`. An `-ity` rule changed the root's sound but found no letters to change.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 11 / 150 (7.3%) | 10 / 150 (6.7%) | – |

legacy:
- 3607182 · **im·benid·ity** /ˌɪmˌbi:ˈnɪd.ɪ.ti:/ · root b=b e=i: n=n i=aɪ d=d e=∅
- 3610182 · **dry·ity** /ˈdrɪ.ə.ti:/ · root d=d r=r y=aɪ
- 3622750 · **grerak·ity** /ˌgrɛˈreɪs.ɪ.ti:/ · root g=g r=r e=ɛ r=r ake=eɪ+k
- 3625111 · **gatteadlin·ity** /gæˌtʰɛdˈlɪn.ɪ.ti:/ · root g=g a=æ tt=t ea=ɛ d=d l=l i=aɪ n=n
- 3625950 · **wolind·ity** /ˌwɔˈlɪnd.ə.tʰi:/ · root w=w o=ɔ l=l i=aɪ n=n d=d

trigram:
- 3607182 · **im·benid·ity** /ˌɪmˌbi:ˈnɪd.ɪ.ti:/ · root b=b e=i: n=n i=aɪ de=d
- 3610182 · **dry·ity** /ˈdrɪ.ə.ti:/ · root d=d r=r y=aɪ
- 3622750 · **grarak·ity** /ˌgrɛˈreɪs.ɪ.ti:/ · root g=g r=r a=ɛ r=r a=eɪ ke=k
- 3625950 · **walind·ity** /ˌwɔˈlɪnd.ə.tʰi:/ · root w=w a=ɔ l=l i=aɪ n=n d=d
- 3626906 · **dicticiv·ity** /ˌdɪk.tʰəˈsɪv.ɪ.tʰi:/ · root d=d i=ɪ c=k t=t i=ə c=s i=aɪ ve=v

### join:three-vowels

Rules: `(none)`. Three or more vowel letters across the root–suffix join (`spau`+`ed`, `ritia`+`ing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 107 / 24886 (0.43%) | 254 / 24886 (1.02%) | – |

legacy:
- 3604687 · **ste·ous** /ˈsti:.əs/ · root s=s t=t ee=i:
- 3605280 · **droo·ing** /ˈdru.ɪŋ/ · root d=d r=r oo=u
- 3605360 · **yerpou·ing** /ˈjɚ.paʊ.ɪŋ/ · root y=j er=ɚ p=p ou=aʊ
- 3605703 · **curfi·ous** /kʰɚˈfaɪ.əs/ · root c=k ur=ɚ f=f y=aɪ
- 3606157 · **goo·ing** /ˈgu.ɪŋ/ · root g=g oo=u

trigram:
- 3604008 · **miatursia·ing** /məˈtʃɚʒ.ə.ɪŋ/ · root m=m i=ɪ at=tʃ ur=ɚ si=ʒ a=ə
- 3604017 · **nocia·ed** /ˈnəʊ.ʃəd/ · root n=n o=əʊ ci=ʃ a=ə
- 3604248 · **mubou·er** /mʌˈbu.ɚ/ · root m=m u=ʌ b=b ou=u
- 3604333 · **un·rectia·ing** /ˌʌnˈrɛk.ʃə.ɪŋ/ · root r=r e=ɛ c=k ti=ʃ a=ə
- 3604352 · **cartia·ize** /ˈkʰɑr.ʃə.aɪz/ · root c=k a=ɑ r=r ti=ʃ a=ə

## Legacy: words where each named edit fired (trace, `baseSpelling.edits`)

| edit | words |
|---|---:|
| `spellingRule:magic-e` | 3436 |
| `silentE:marker` | 3319 |
| `silentE:swap` | 2710 |
| `hardLetter:hard-c` | 1640 |
| `spellingRule:oa-to-split` | 986 |
| `letterContext:hard-c-onset` | 847 |
| `spellingRule:no-final-i` | 665 |
| `silentE:append` | 618 |
| `medialOnsetDoubling` | 548 |
| `spellingRule:cw-to-qu` | 529 |
| `letterContext:soft-c` | 435 |
| `orthographicRepair:hard-g-silent-u` | 275 |
| `deduplicateSyllableJoin` | 234 |
| `spellingRule:ie-ue-hard-c-to-k` | 173 |
| `spellingRule:cst-to-xt` | 134 |
| `medialClosureSpelling` | 118 |
| `spellingRule:ae-unsplit-to-ai` | 106 |
| `spellingRule:magic-e-ie-ue` | 93 |
| `spellingRule:ckt-to-ct` | 81 |
| `spellingBudget:respell` | 78 |
| `spellingRule:gz-to-x` | 77 |
| `spellingRule:iw-to-w` | 72 |
| `spellingRule:ae-hard-c-to-k` | 66 |
| `spellingRule:nc-to-nk` | 59 |
| `spellingRule:ks-to-x` | 57 |
| `spellingRule:ae-before-e-coda` | 53 |
| `spellingRule:cw-before-u-to-kw` | 46 |
| `spellingRule:no-final-v` | 29 |
| `deduplicateAdjacentLetters` | 24 |
| `spellingRule:ow-cluster-simplify` | 22 |
| `spellingRule:uw-to-w` | 14 |
| `spellingRule:ie-ue-before-e-coda` | 13 |
| `spellingRule:cx-to-x` | 12 |
| `spellingRule:ae-hard-g-to-gue` | 8 |
| `spellingRule:iy-to-y` | 5 |
| `gapSpelling:what` | 3 |
| `gapSpelling:you` | 2 |
| `gapSpelling:could` | 2 |
| `gapSpelling:be` | 1 |
| `gapSpelling:do` | 1 |
| `spellingRule:eng-to-ing` | 1 |
| `gapSpelling:would` | 1 |
| `gapSpelling:when` | 1 |
| `spellingRule:sibilant-s-epenthesis` | 1 |

## Legacy: doubling at selection (trace, `graphemeSelections[].doubling.result`)

| sound:form | words |
|---|---:|
| `l:ll` | 699 |
| `s:ss` | 414 |
| `k:ck` | 337 |
| `f:ff` | 268 |
| `t:tt` | 159 |
| `n:nn` | 158 |
| `m:mm` | 148 |
| `z:zz` | 118 |
| `r:rr` | 93 |
| `d:dd` | 76 |
| `p:pp` | 68 |
| `b:bb` | 58 |
| `g:gg` | 17 |
