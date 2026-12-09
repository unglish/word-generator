# Per-rule measures, sounds held fixed

- Generated: 62544 consecutive seeds from 1 (every word; 0 affixed). Each seed's root sounds are the default generator's. `legacy` is the default generator's own word. The trigram (`fitted-pair-trigram`) spells the same root on the same spell stream, sees the same suffix, and then runs what a fitted config runs after the writer: the join rules, the budget check and the consonant-letter cap. No gap spellings, no medial onset doubler.
- Dictionary: 0 audited CMU roots from the writer alignment (`aligned.jsonl`, one vote each), letters grouped as the aligner grouped them. **Not available in this run.**
- "words" rows count words that show the pattern, over the words where it can occur. "positions" rows count sites. Examples: the first five in seed order (dictionary: alphabetical), with each root's letter groups as `letters=sounds`. Legacy groups after a rewrite can own several sounds; a group with `∅` owns letters no sound claims.

## Spelling rules

### rule:nc-to-nk

Rules: `nc-to-nk`. The rule's pattern `nc(?=[^eiyaouhlr]|$)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 135 / 62544 (0.22%) | 135 / 62544 (0.22%) | – |

legacy:
- 682 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 683 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 684 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 802 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t
- 803 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t

trigram:
- 682 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 683 · **accupuncture** /acupuncture/ · root a=æ cc=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 684 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 802 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t
- 803 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t

### rule:ae-hard-c-to-k

Rules: `ae-hard-c-to-k`. The rule's pattern `(?<=ae)(ck?)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:ae-hard-g-to-gue

Rules: `ae-hard-g-to-gue`. The rule's pattern `(a)(e)(g)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:ie-ue-hard-c-to-k

Rules: `ie-ue-hard-c-to-k`. The rule's pattern `(?<=[iu]e)(ck?)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:magic-e

Rules: `magic-e`. The rule's pattern `([aiouy])(e)([bcdfghjklmnpqrstvwxyz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 123 / 62544 (0.20%) | 113 / 62544 (0.18%) | – |

legacy:
- 442 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 443 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 444 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 3382 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d
- 3383 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d

trigram:
- 442 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 1550 · **eyel** /aisle/ · root eye=aɪ l=l
- 1551 · **eyel** /aisle/ · root eye=aɪ l=l
- 3382 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d
- 3383 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d

### rule:magic-e-ie-ue

Rules: `magic-e-ie-ue`. The rule's pattern `([iu])(e)([bcdfghjklmnpqrstvwxyz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 93 / 62544 (0.15%) | 85 / 62544 (0.14%) | – |

legacy:
- 442 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 443 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 444 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 3382 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d
- 3383 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d

trigram:
- 442 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 3382 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d
- 3383 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d
- 3384 · **argued** /argued/ · root a=ɑ r=r g=g+j ue=u d=d
- 5038 · **barbecued** /barbecued/ · root b=b a=ɑ r=r b=b e=ɪ c=k+j ue=u d=d

### rule:ie-ue-before-e-coda

Rules: `ie-ue-before-e-coda`. The rule's pattern `([iu])(e)([bcdfgjklmnpqrstvz]e)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:ae-before-e-coda

Rules: `ae-before-e-coda`. The rule's pattern `(a)(e)([bcdfghjklmnpqrstvwxz]u?e|nge)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:ae-unsplit-to-ai

Rules: `ae-unsplit-to-ai`. The rule's pattern `(a)(e)([a-z]+)$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 12 / 62544 (0.02%) | 11 / 62544 (0.02%) | – |

legacy:
- 1096 · **aesthete** /aesthete/ · root ae=ɛ s=s th=θ e=i: te=t
- 1097 · **aesthete** /aesthete/ · root ae=ɛ s=s th=θ e=i: te=t
- 1098 · **aesthete** /aesthete/ · root ae=ɛ s=s th=θ e=i: te=t
- 1099 · **aesthetic** /aesthetic/ · root ae=ɛ s=s th=θ e=ɛ t=t i=ɪ c=k
- 1100 · **aesthetic** /aesthetic/ · root ae=ɛ s=s th=θ e=ɛ t=t i=ɪ c=k

trigram:
- 1096 · **aesthete** /aesthete/ · root ae=ɛ s=s th=θ e=i: te=t
- 1097 · **aesthete** /aesthete/ · root ae=ɛ s=s th=θ e=i: te=t
- 1099 · **aesthetic** /aesthetic/ · root ae=ɛ s=s th=θ e=ɛ t=t i=ɪ c=k
- 1100 · **aesthetic** /aesthetic/ · root ae=ɛ s=s th=θ e=ɛ t=t i=ɪ c=k
- 1101 · **aesthetic** /aesthetic/ · root ae=ɛ s=s th=θ e=ɛ t=t i=ɪ c=k

### rule:oa-to-split

Rules: `oa-to-split`. The rule's pattern `(oa)([bcdklmnpstvz])$` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 249 / 62544 (0.40%) | 247 / 62544 (0.39%) | – |

legacy:
- 1201 · **afloat** /afloat/ · root a=ə f=f l=l oa=əʊ t=t
- 1202 · **afloat** /afloat/ · root a=ə f=f l=l oa=əʊ t=t
- 1203 · **afloat** /afloat/ · root a=ə f=f l=l oa=əʊ t=t
- 5692 · **bemoan** /bemoan/ · root b=b e=ɪ m=m oa=əʊ n=n
- 5693 · **bemoan** /bemoan/ · root b=b e=ɪ m=m oa=əʊ n=n

trigram:
- 1201 · **afloat** /afloat/ · root a=ə f=f l=l oa=əʊ t=t
- 1202 · **affloat** /afloat/ · root a=ə ff=f l=l oa=əʊ t=t
- 1203 · **afloat** /afloat/ · root a=ə f=f l=l oa=əʊ t=t
- 2396 · **anemoan** /anemone/ · root a=æ n=n e=ɪ m=m oa=əʊ n=n
- 5692 · **bemoan** /bemoan/ · root b=b e=ɪ m=m oa=əʊ n=n

### rule:ew-cluster-simplify

Rules: `ew-cluster-simplify`. The rule's pattern `ew(?=[bcdfghjklmnpqrstvwxyz]{2})` (syllable scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:ow-cluster-simplify

Rules: `ow-cluster-simplify`. The rule's pattern `(ow)(?=[bcdfghjklmnpqrstvwxyz]{2})` (syllable scope, with its letter roles) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 9 / 62544 (0.01%) | 9 / 62544 (0.01%) | – |

legacy:
- 25942 · **growth** /growth/ · root g=g r=r ow=əʊ th=θ
- 25943 · **growth** /growth/ · root g=g r=r ow=əʊ th=θ
- 25944 · **growth** /growth/ · root g=g r=r ow=əʊ th=θ
- 58846 · **unbeknownst** /unbeknownst/ · root u=ə n=n b=b e=i: kn=n ow=əʊ n=n s=s t=t
- 58847 · **unbeknownst** /unbeknownst/ · root u=ə n=n b=b e=i: kn=n ow=əʊ n=n s=s t=t

trigram:
- 25942 · **growth** /growth/ · root g=g r=r ow=əʊ th=θ
- 25943 · **growth** /growth/ · root g=g r=r ow=əʊ th=θ
- 25944 · **growth** /growth/ · root g=g r=r ow=əʊ th=θ
- 58846 · **unbeknownst** /unbeknownst/ · root u=ə n=n b=b e=i: kn=n ow=əʊ n=n s=s t=t
- 58847 · **unbeknownst** /unbeknownst/ · root u=ə n=n b=b e=i: kn=n ow=əʊ n=n s=s t=t

### rule:ks-to-x

Rules: `ks-to-x`. The rule's pattern `(?<=[aeiouy]c|[aeiouyn])ks` (both scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 105 / 62544 (0.17%) | 98 / 62544 (0.16%) | – |

legacy:
- 4657 · **backseat** /backseat/ · root b=b a=æ ck=k s=s ea=i: t=t
- 4658 · **backseat** /backseat/ · root b=b a=æ ck=k s=s ea=i: t=t
- 4659 · **backseat** /backseat/ · root b=b a=æ ck=k s=s ea=i: t=t
- 4660 · **backside** /backside/ · root b=b a=æ ck=k s=s i=aɪ de=d
- 4661 · **backside** /backside/ · root b=b a=æ ck=k s=s i=aɪ de=d

trigram:
- 2686 · **anthracks** /anthrax/ · root a=æ n=n th=θ r=r a=æ ck=k s=s
- 2688 · **anthracks** /anthrax/ · root a=æ n=n th=θ r=r a=æ ck=k s=s
- 4657 · **backseat** /backseat/ · root b=b a=æ ck=k s=s ea=i: t=t
- 4658 · **backseate** /backseat/ · root b=b a=æ ck=k s=s ea=i: te=t
- 4659 · **backseat** /backseat/ · root b=b a=æ ck=k s=s ea=i: t=t

### rule:cx-to-x

Rules: `cx-to-x`. The rule's pattern `cx` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:cst-to-xt

Rules: `cst-to-xt`. The rule's pattern `cs(?=t)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 9 / 62544 (0.01%) | 3 / 62544 (0.00%) | – |

legacy:
- 18598 · **ecstasy** /ecstasy/ · root e=ɛ c=k s=s t=t a=ə s=s y=i:
- 18599 · **ecstasy** /ecstasy/ · root e=ɛ c=k s=s t=t a=ə s=s y=i:
- 18600 · **ecstasy** /ecstasy/ · root e=ɛ c=k s=s t=t a=ə s=s y=i:
- 18601 · **ecstatic** /ecstatic/ · root e=ɛ c=k s=s t=t a=æ t=t i=ɪ c=k
- 18602 · **ecstatic** /ecstatic/ · root e=ɛ c=k s=s t=t a=æ t=t i=ɪ c=k

trigram:
- 50300 · **secstuplet** /sextuplet/ · root s=s e=ɛ c=k s=s t=t u=ʌ p=p l=l e=ɛ t=t
- 58030 · **tricster** /trickster/ · root t=t r=r i=ɪ c=k s=s t=t er=ɚ
- 58031 · **tricster** /trickster/ · root t=t r=r i=ɪ c=k s=s t=t er=ɚ

### rule:gz-to-x

Rules: `gz-to-x`. The rule's pattern `gz(?=[aeiouy])` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 62544 (0.00%) | 3 / 62544 (0.00%) | – |

legacy:
- 62464 · **zigzag** /zigzag/ · root z=z i=ɪ g=g z=z a=æ g=g
- 62465 · **zigzag** /zigzag/ · root z=z i=ɪ g=g z=z a=æ g=g
- 62466 · **zigzag** /zigzag/ · root z=z i=ɪ g=g z=z a=æ g=g

trigram:
- 62464 · **zigzag** /zigzag/ · root z=z i=ɪ g=g z=z a=æ g=g
- 62465 · **zigzag** /zigzag/ · root z=z i=ɪ g=g z=z a=æ g=g
- 62466 · **zigzag** /zigzag/ · root z=z i=ɪ g=g z=z a=æ g=g

### rule:sibilant-s-epenthesis

Rules: `sibilant-s-epenthesis`. The rule's pattern `((?:t?ch)|sh)s` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 9 / 62544 (0.01%) | 9 / 62544 (0.01%) | – |

legacy:
- 14677 · **dachshund** /dachshund/ · root d=d a=ɑ ch=k s=s h=h u=ʊ n=n d=d
- 14678 · **dachshund** /dachshund/ · root d=d a=ɑ ch=k s=s h=h u=ʊ n=n d=d
- 14679 · **dachshund** /dachshund/ · root d=d a=ɑ ch=k s=s h=h u=ʊ n=n d=d
- 23899 · **fuchsias** /fuchsias/ · root f=f u=j+u chsi=ʃ a=ə s=z
- 23900 · **fuchsias** /fuchsias/ · root f=f u=j+u chsi=ʃ a=ə s=z

trigram:
- 14677 · **dachshund** /dachshund/ · root d=d a=ɑ ch=k s=s h=h u=ʊ n=n d=d
- 14678 · **dachshund** /dachshund/ · root d=d a=ɑ ch=k s=s h=h u=ʊ n=n d=d
- 14679 · **dachshund** /dachshund/ · root d=d a=ɑ ch=k s=s h=h u=ʊ n=n d=d
- 23899 · **fuchsias** /fuchsias/ · root f=f u=j+u chsi=ʃ a=ə s=z
- 23900 · **fuchsias** /fuchsias/ · root f=f u=j+u chsi=ʃ a=ə s=z

### rule:cw-before-u-to-kw

Rules: `cw-before-u-to-kw`. The rule's pattern `cw(?=u)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:cw-to-qu

Rules: `cw-to-qu`. The rule's pattern `cw(?!u)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:no-final-v

Rules: `no-final-v`. The rule's pattern `v$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 62544 (0.01%) | 3 / 62544 (0.00%) | – |

legacy:
- 47656 · **rev** /rev/ · root r=r e=ɛ v=v
- 47657 · **rev** /rev/ · root r=r e=ɛ v=v
- 47658 · **rev** /rev/ · root r=r e=ɛ v=v
- 59566 · **v** /v/ · root v=v+i:
- 59567 · **v** /v/ · root v=v+i:

trigram:
- 47656 · **rev** /rev/ · root r=r e=ɛ v=v
- 47657 · **rev** /rev/ · root r=r e=ɛ v=v
- 47658 · **rev** /rev/ · root r=r e=ɛ v=v

### rule:no-final-j

Rules: `no-final-j`. The rule's pattern `j$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 62544 (0.01%) | 3 / 62544 (0.00%) | – |

legacy:
- 26377 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26378 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26379 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 31177 · **j** /j/ · root j=dʒ+eɪ
- 31178 · **j** /j/ · root j=dʒ+eɪ

trigram:
- 26377 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26378 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26379 · **hajj** /hajj/ · root h=h a=æ jj=dʒ

### rule:no-final-i

Rules: `no-final-i`. The rule's pattern `i$` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 237 / 62544 (0.38%) | 230 / 62544 (0.37%) | – |

legacy:
- 1657 · **alibi** /alibi/ · root a=æ l=l i=ə b=b i=aɪ
- 1658 · **alibi** /alibi/ · root a=æ l=l i=ə b=b i=aɪ
- 1659 · **alibi** /alibi/ · root a=æ l=l i=ə b=b i=aɪ
- 1696 · **alkali** /alkali/ · root a=æ l=l k=k a=ə l=l i=aɪ
- 1697 · **alkali** /alkali/ · root a=æ l=l k=k a=ə l=l i=aɪ

trigram:
- 607 · **accremoni** /acrimony/ · root a=æ cc=k r=r e=ɪ m=m o=əʊ n=n i=i:
- 868 · **admiscibiliti** /admissibility/ · root a=ə d=d m=m i=ɪ sc=s i=ə b=b i=ɪ l=l i=ə t=t i=i:
- 1594 · **alchemi** /alchemy/ · root a=æ l=l ch=k e=ə m=m i=i:
- 1659 · **allibi** /alibi/ · root a=æ ll=l i=ə b=b i=aɪ
- 1736 · **alleli** /allele/ · root a=ə ll=l e=ɛ l=l i=i:

### rule:ngx-to-nks

Rules: `ngx-to-nks`. The rule's pattern `ngx` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:eng-to-ing

Rules: `eng-to-ing`. The rule's pattern `eng(?=s?$)` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 62544 (0.00%) | 3 / 62544 (0.00%) | – |

legacy:
- 24865 · **ginseng** /ginseng/ · root g=dʒ i=ɪ n=n s=s e=ɛ ng=ŋ
- 24866 · **ginseng** /ginseng/ · root g=dʒ i=ɪ n=n s=s e=ɛ ng=ŋ
- 24867 · **ginseng** /ginseng/ · root g=dʒ i=ɪ n=n s=s e=ɛ ng=ŋ

trigram:
- 24865 · **ginseng** /ginseng/ · root g=dʒ i=ɪ n=n s=s e=ɛ ng=ŋ
- 24866 · **ginseng** /ginseng/ · root g=dʒ i=ɪ n=n s=s e=ɛ ng=ŋ
- 24867 · **ginseng** /ginseng/ · root g=dʒ i=ɪ n=n s=s e=ɛ ng=ŋ

### rule:ngk-to-nk

Rules: `ngk-to-nk`. The rule's pattern `ng([kc])` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### rule:ckt-to-ct

Rules: `ckt-to-ct`. The rule's pattern `ckt` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 12 / 62544 (0.02%) | 15 / 62544 (0.02%) | – |

legacy:
- 4690 · **backtrack** /backtrack/ · root b=b a=æ ck=k t=t r=r a=æ ck=k
- 4691 · **backtrack** /backtrack/ · root b=b a=æ ck=k t=t r=r a=æ ck=k
- 4692 · **backtrack** /backtrack/ · root b=b a=æ ck=k t=t r=r a=æ ck=k
- 6328 · **blacktop** /blacktop/ · root b=b l=l a=æ ck=k t=t o=ɑ p=p
- 6329 · **blacktop** /blacktop/ · root b=b l=l a=æ ck=k t=t o=ɑ p=p

trigram:
- 2718 · **auntibackterial** /antibacterial/ · root au=æ n=n t=t i=i: b=b a=æ ck=k t=t e=ɪ r=r i=i: a=ə l=l
- 4690 · **backtrack** /backtrack/ · root b=b a=æ ck=k t=t r=r a=æ ck=k
- 4691 · **backtrak** /backtrack/ · root b=b a=æ ck=k t=t r=r a=æ k=k
- 6328 · **blacktop** /blacktop/ · root b=b l=l a=æ ck=k t=t o=ɑ p=p
- 6330 · **blacktop** /blacktop/ · root b=b l=l a=æ ck=k t=t o=ɑ p=p

### rule:iy-to-y

Rules: `iy-to-y`. The rule's pattern `iy` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 12 / 62544 (0.02%) | 13 / 62544 (0.02%) | – |

legacy:
- 1693 · **aliyah** /aliyah/ · root a=ə l=l i=i: yah=ə
- 1694 · **aliyah** /aliyah/ · root a=ə l=l i=i: yah=ə
- 1695 · **aliyah** /aliyah/ · root a=ə l=l i=i: yah=ə
- 37465 · **multiyear** /multiyear/ · root m=m u=ʌ l=l t=t i=i: y=j ea=i: r=r
- 37466 · **multiyear** /multiyear/ · root m=m u=ʌ l=l t=t i=i: y=j ea=i: r=r

trigram:
- 7098 · **bougainviliyah** /bougainvillea/ · root b=b ou=u g=g ai=eɪ n=n v=v i=ɪ l=l i=i: yah=ə
- 27202 · **hemopheliyah** /hemophilia/ · root h=h e=i: m=m o=ə ph=f e=i: l=l i=i: yah=ə
- 27203 · **hemophiliyah** /hemophilia/ · root h=h e=i: m=m o=ə ph=f i=i: l=l i=i: yah=ə
- 27204 · **hemophiliyah** /hemophilia/ · root h=h e=i: m=m o=ə ph=f i=i: l=l i=i: yah=ə
- 37465 · **multiyear** /multiyear/ · root m=m u=ʌ l=l t=t i=i: y=j ea=i: r=r

### rule:uw-to-w

Rules: `uw-to-w`. The rule's pattern `uw` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 62544 (0.00%) | 3 / 62544 (0.00%) | – |

legacy:
- 56803 · **thruway** /thruway/ · root th=θ r=r u=u w=w ay=eɪ
- 56804 · **thruway** /thruway/ · root th=θ r=r u=u w=w ay=eɪ
- 56805 · **thruway** /thruway/ · root th=θ r=r u=u w=w ay=eɪ

trigram:
- 56803 · **thruway** /thruway/ · root th=θ r=r u=u w=w ay=eɪ
- 56804 · **thruway** /thruway/ · root th=θ r=r u=u w=w ay=eɪ
- 56805 · **thruway** /thruway/ · root th=θ r=r u=u w=w ay=eɪ

### rule:iw-to-w

Rules: `iw-to-w`. The rule's pattern `iw` (word scope) in the root as written. For legacy: what is left after every stage.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 18 / 62544 (0.03%) | 18 / 62544 (0.03%) | – |

legacy:
- 2839 · **antiwar** /antiwar/ · root a=æ n=n t=t i=aɪ w=w a=ɔ r=r
- 2840 · **antiwar** /antiwar/ · root a=æ n=n t=t i=aɪ w=w a=ɔ r=r
- 2841 · **antiwar** /antiwar/ · root a=æ n=n t=t i=aɪ w=w a=ɔ r=r
- 4786 · **bailiwick** /bailiwick/ · root b=b ai=eɪ l=l i=ɪ w=w i=ɪ ck=k
- 4787 · **bailiwick** /bailiwick/ · root b=b ai=eɪ l=l i=ɪ w=w i=ɪ ck=k

trigram:
- 2839 · **antiwar** /antiwar/ · root a=æ n=n t=t i=aɪ w=w a=ɔ r=r
- 2840 · **auntiwar** /antiwar/ · root au=æ n=n t=t i=aɪ w=w a=ɔ r=r
- 2841 · **antiwar** /antiwar/ · root a=æ n=n t=t i=aɪ w=w a=ɔ r=r
- 4786 · **bailiwik** /bailiwick/ · root b=b ai=eɪ l=l i=ɪ w=w i=ɪ k=k
- 4787 · **bailiwic** /bailiwick/ · root b=b ai=eɪ l=l i=ɪ w=w i=ɪ c=k

### kw:qu-share

Rules: `cw-to-qu`, `cw-before-u-to-kw`, `#486 slip 2`. Adjacent /k w/ in the root: share whose letters start with `qu` (`quack`), against `kw`, `cw`, `cqu`, `ckw`…

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 774 / 864 (89.6%) | 770 / 864 (89.1%) | – |

legacy:
- 556 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 557 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 558 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 559 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s
- 560 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s

trigram:
- 556 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 557 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 558 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 559 · **acquaintence** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t e=ə n=n ce=s
- 560 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s

### kw:kw-letters

Rules: `cw-before-u-to-kw`, `#486 slip 2`. Adjacent /k w/ written with the letters `kw` or `cw`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 60 / 864 (6.9%) | 60 / 864 (6.9%) | – |

legacy:
- 4477 · **awkward** /awkward/ · root aw=ɑ k=k w=w ar=ɚ d=d
- 4478 · **awkward** /awkward/ · root aw=ɑ k=k w=w ar=ɚ d=d
- 4479 · **awkward** /awkward/ · root aw=ɑ k=k w=w ar=ɚ d=d
- 4696 · **backward** /backward/ · root b=b a=æ ck=k w=w ar=ɚ d=d
- 4697 · **backward** /backward/ · root b=b a=æ ck=k w=w ar=ɚ d=d

trigram:
- 4477 · **awkward** /awkward/ · root aw=ɑ k=k w=w ar=ɚ d=d
- 4478 · **ockward** /awkward/ · root o=ɑ ck=k w=w ar=ɚ d=d
- 4479 · **awkward** /awkward/ · root aw=ɑ k=k w=w ar=ɚ d=d
- 4696 · **backward** /backward/ · root b=b a=æ ck=k w=w ar=ɚ d=d
- 4697 · **backward** /backward/ · root b=b a=æ ck=k w=w ar=ɚ d=d

### ks:x-share-root-final

Rules: `ks-to-x`, `cx-to-x`, `hardLetter:hard-c (rootFinal tails)`, `#510`. Root ends in coda /k s/: share written `x` (`box`), against `ks`, `cks`, `cs`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 294 / 363 (81.0%) | 282 / 363 (77.7%) | – |

legacy:
- 1153 · **affix** /affix/ · root a=æ ff=f i=ɪ x=k+s
- 1154 · **affix** /affix/ · root a=æ ff=f i=ɪ x=k+s
- 1155 · **affix** /affix/ · root a=æ ff=f i=ɪ x=k+s
- 2539 · **annex** /annex/ · root a=æ nn=n e=ɛ x=k+s
- 2540 · **annex** /annex/ · root a=æ nn=n e=ɛ x=k+s

trigram:
- 1153 · **affix** /affix/ · root a=æ ff=f i=ɪ x=k+s
- 1154 · **affix** /affix/ · root a=æ ff=f i=ɪ x=k+s
- 1155 · **affix** /affix/ · root a=æ ff=f i=ɪ x=k+s
- 2539 · **annex** /annex/ · root a=æ nn=n e=ɛ x=k+s
- 2541 · **annex** /annex/ · root a=æ nn=n e=ɛ x=k+s

### ks:x-share-medial

Rules: `ks-to-x`, `cst-to-xt`. Adjacent /k s/ not at the root's end: share written with an `x`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 1065 / 1323 (80.50%) | 1091 / 1323 (82.46%) | – |

legacy:
- 1156 · **affixing** /affixing/ · root a=ə ff=f i=ɪ x=k+s i=ɪ ng=ŋ
- 1157 · **affixing** /affixing/ · root a=ə ff=f i=ɪ x=k+s i=ɪ ng=ŋ
- 1158 · **affixing** /affixing/ · root a=ə ff=f i=ɪ x=k+s i=ɪ ng=ŋ
- 2032 · **ambidextrous** /ambidextrous/ · root a=æ m=m b=b i=ə d=d e=ɛ x=k+s t=t r=r ou=ə s=s
- 2033 · **ambidextrous** /ambidextrous/ · root a=æ m=m b=b i=ə d=d e=ɛ x=k+s t=t r=r ou=ə s=s

trigram:
- 365 · **axident** /accident/ · root a=æ x=k+s i=ə d=d e=ə n=n t=t
- 366 · **axident** /accident/ · root a=æ x=k+s i=ə d=d e=ə n=n t=t
- 1156 · **affixing** /affixing/ · root a=ə ff=f i=ɪ x=k+s i=ɪ ng=ŋ
- 1157 · **affixing** /affixing/ · root a=ə ff=f i=ɪ x=k+s i=ɪ ng=ŋ
- 1158 · **offixing** /affixing/ · root o=ə ff=f i=ɪ x=k+s i=ɪ ng=ŋ

### gz:x-share

Rules: `gz-to-x`. Adjacent /g z/ before a vowel: share written with an `x` (`exam`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 159 / 162 (98.1%) | 159 / 162 (98.1%) | – |

legacy:
- 4348 · **auxiliary** /auxiliary/ · root au=ɑ x=g+z i=ɪ l=l i=j ar=ɚ y=i:
- 4349 · **auxiliary** /auxiliary/ · root au=ɑ x=g+z i=ɪ l=l i=j ar=ɚ y=i:
- 4350 · **auxiliary** /auxiliary/ · root au=ɑ x=g+z i=ɪ l=l i=j ar=ɚ y=i:
- 11074 · **coexist** /coexist/ · root c=k o=əʊ e=ə x=g+z i=ɪ s=s t=t
- 11075 · **coexist** /coexist/ · root c=k o=əʊ e=ə x=g+z i=ɪ s=s t=t

trigram:
- 4348 · **auxiliary** /auxiliary/ · root au=ɑ x=g+z i=ɪ l=l i=j ar=ɚ y=i:
- 4349 · **auxiliary** /auxiliary/ · root au=ɑ x=g+z i=ɪ l=l i=j ar=ɚ y=i:
- 4350 · **auxiliary** /auxiliary/ · root au=ɑ x=g+z i=ɪ l=l i=j ar=ɚ y=i:
- 11074 · **coexist** /coexist/ · root c=k o=əʊ e=ə x=g+z i=ɪ s=s t=t
- 11075 · **coexist** /coexist/ · root c=k o=əʊ e=ə x=g+z i=ɪ s=s t=t

### ng:ink-share

Rules: `ngk-to-nk`, `ngx-to-nks`, `nc-to-nk`. Adjacent /ŋ k/: share written `nk` or `nc` (`think`, `uncle`), against `ngk`, `ngc`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 687 / 720 (95.4%) | 683 / 720 (94.9%) | – |

legacy:
- 682 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 683 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 684 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 802 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t
- 803 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t

trigram:
- 682 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 683 · **accupuncture** /acupuncture/ · root a=æ cc=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 684 · **acupuncture** /acupuncture/ · root a=æ c=k u=j+u p=p u=ʌ n=ŋ c=k t=tʃ ure=ɚ
- 802 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t
- 803 · **adjunct** /adjunct/ · root a=æ dj=dʒ u=ʌ n=ŋ c=k t=t

## Silent e

### silent-e:split-share

Rules: `silentE:swap`, `silentE:marker`, `magic-e`, `magic-e-ie-ue`, `oa-to-split`, `ae-before-e-coda`, `ie-ue-before-e-coda`. Root-final syllable with a long vowel /eɪ aɪ i: əʊ u/ and one coda consonant: share whose root ends in the split shape (one vowel letter, consonant letters, final e: `make`, `time`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 5814 / 9462 (61.45%) | 5648 / 9462 (59.69%) | – |

legacy:
- 22 · **abate** /abate/ · root a=ə b=b a=eɪ te=t
- 23 · **abate** /abate/ · root a=ə b=b a=eɪ te=t
- 24 · **abate** /abate/ · root a=ə b=b a=eɪ te=t
- 40 · **abdicate** /abdicate/ · root a=æ b=b d=d i=ə c=k a=eɪ te=t
- 41 · **abdicate** /abdicate/ · root a=æ b=b d=d i=ə c=k a=eɪ te=t

trigram:
- 22 · **obate** /abate/ · root o=ə b=b a=eɪ te=t
- 23 · **abate** /abate/ · root a=ə b=b a=eɪ te=t
- 24 · **abate** /abate/ · root a=ə b=b a=eɪ te=t
- 40 · **abdicate** /abdicate/ · root a=æ b=b d=d i=ə c=k a=eɪ te=t
- 41 · **abdicate** /abdicate/ · root a=æ b=b d=d i=ə c=k a=eɪ te=t

### silent-e:closed-e-digraph

Rules: `magic-e`, `magic-e-ie-ue`, `ae-unsplit-to-ai`. Same syllables: share whose vowel is an e-digraph left before the coda (`tiem`, `baek`, `toek`), the shape magic-e splits.

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 279 / 9462 (2.95%) | 264 / 9462 (2.79%) | – |

legacy:
- 442 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 443 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 444 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 1036 · **advisories** /advisories/ · root a=ə d=d v=v i=aɪ s=z or=ɚ ie=i: s=z
- 1037 · **advisories** /advisories/ · root a=ə d=d v=v i=aɪ s=z or=ɚ ie=i: s=z

trigram:
- 442 · **accrued** /accrued/ · root a=ə cc=k r=r ue=u d=d
- 1036 · **advisories** /advisories/ · root a=ə d=d v=v i=aɪ s=z or=ɚ ie=i: s=z
- 1037 · **advisories** /advisories/ · root a=ə d=d v=v i=aɪ s=z or=ɚ ie=i: s=z
- 1038 · **advisories** /advisories/ · root a=ə d=d v=v i=aɪ s=z or=ɚ ie=i: s=z
- 1550 · **eyel** /aisle/ · root eye=aɪ l=l

### silent-e:after-cluster-long

Rules: `silentE codaLimit`. Root-final syllable with a long vowel and two or more coda sounds: share written as a split across the cluster (one vowel letter, two or more consonant letters, final e: `snunde`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 66 / 543 (12.2%) | 62 / 543 (11.4%) | – |

legacy:
- 1258 · **aftertaste** /aftertaste/ · root a=æ f=f t=t er=ɚ t=t a=eɪ s=s te=t
- 1259 · **aftertaste** /aftertaste/ · root a=æ f=f t=t er=ɚ t=t a=eɪ s=s te=t
- 1260 · **aftertaste** /aftertaste/ · root a=æ f=f t=t er=ɚ t=t a=eɪ s=s te=t
- 3478 · **arrange** /arrange/ · root arr=ɚ a=eɪ n=n ge=dʒ
- 3479 · **arrange** /arrange/ · root arr=ɚ a=eɪ n=n ge=dʒ

trigram:
- 3478 · **arrange** /arrange/ · root arr=ɚ a=eɪ n=n ge=dʒ
- 3479 · **arrange** /arrange/ · root arr=ɚ a=eɪ n=n ge=dʒ
- 3480 · **arrange** /arrange/ · root arr=ɚ a=eɪ n=n ge=dʒ
- 5251 · **baste** /baste/ · root b=b a=eɪ s=s te=t
- 5253 · **baste** /baste/ · root b=b a=eɪ s=s te=t

### silent-e:final-v

Rules: `silentE:append (v)`, `no-final-v`. Root ends in the letter v.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 62544 (0.01%) | 3 / 62544 (0.00%) | – |

legacy:
- 47656 · **rev** /rev/ · root r=r e=ɛ v=v
- 47657 · **rev** /rev/ · root r=r e=ɛ v=v
- 47658 · **rev** /rev/ · root r=r e=ɛ v=v
- 59566 · **v** /v/ · root v=v+i:
- 59567 · **v** /v/ · root v=v+i:

trigram:
- 47656 · **rev** /rev/ · root r=r e=ɛ v=v
- 47657 · **rev** /rev/ · root r=r e=ɛ v=v
- 47658 · **rev** /rev/ · root r=r e=ɛ v=v

### silent-e:final-j

Rules: `no-final-j`. Root ends in the letter j.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 62544 (0.01%) | 3 / 62544 (0.00%) | – |

legacy:
- 26377 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26378 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26379 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 31177 · **j** /j/ · root j=dʒ+eɪ
- 31178 · **j** /j/ · root j=dʒ+eɪ

trigram:
- 26377 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26378 · **hajj** /hajj/ · root h=h a=æ jj=dʒ
- 26379 · **hajj** /hajj/ · root h=h a=æ jj=dʒ

### silent-e:hard-g-e

Rules: `silentE:marker`, `#535`. Root's last sound is /g/ and the root ends in `ge` (`smoge`), which reads /dʒ/.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 62544 (0.00%) | 2 / 62544 (0.00%) | – |

legacy:
- 47122 · **renege** /renege/ · root r=r e=ɪ n=n e=ɪ ge=g
- 47123 · **renege** /renege/ · root r=r e=ɪ n=n e=ɪ ge=g
- 47124 · **renege** /renege/ · root r=r e=ɪ n=n e=ɪ ge=g

trigram:
- 47122 · **rinege** /renege/ · root r=r i=ɪ n=n e=ɪ ge=g
- 47123 · **rinege** /renege/ · root r=r i=ɪ n=n e=ɪ ge=g

## Hard letters and letter contexts

### hard-c:inside-root

Rules: `hardLetter:hard-c (soft-letter)`, `ae-hard-c-to-k`, `ie-ue-hard-c-to-k`. Inside the root, a letter group ending in c (not ck) spells /k/ and the next letter is e, i or y (`farcew`). Letters the join drops do not count.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 62544 (0.00%) | 4 / 62544 (0.01%) | – |

legacy:
- 52012 · **soccer** /soccer/ · root s=s o=ɑ cc=k er=ɚ
- 52013 · **soccer** /soccer/ · root s=s o=ɑ cc=k er=ɚ
- 52014 · **soccer** /soccer/ · root s=s o=ɑ cc=k er=ɚ

trigram:
- 39479 · **occer** /ocker/ · root o=ɑ cc=k er=ɚ
- 39480 · **occer** /ocker/ · root o=ɑ cc=k er=ɚ
- 52013 · **soccer** /soccer/ · root s=s o=ɑ cc=k er=ɚ
- 52014 · **soccer** /soccer/ · root s=s o=ɑ cc=k er=ɚ

### hard-c:at-join

Rules: `hardLetter:hard-c (sees the suffix)`, `hard-c-to-ck`, `unstressed-ic-to-ick`. After the join, the root ends in a c that spells /k/ and the suffix starts with e, i or y (`miereaced`). `-ity` roots whose /k/ becomes /s/ are left out.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### hard-c:root-final-c

Rules: `hardLetter:hard-c (rootFinal)`. The rule's own test: the root ends in c, cs or cse where the c spells /k/; not -ic/-ac (single i or a for a short vowel or /ə/ before it), and not before a suffix starting t, a, o or u (`molstisc`, `bac`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 54 / 62544 (0.09%) | 84 / 62544 (0.13%) | – |

legacy:
- 3271 · **arc** /arc/ · root a=ɑ r=r c=k
- 3272 · **arc** /arc/ · root a=ɑ r=r c=k
- 3273 · **arc** /arc/ · root a=ɑ r=r c=k
- 6463 · **bloc** /bloc/ · root b=b l=l o=ɑ c=k
- 6464 · **bloc** /bloc/ · root b=b l=l o=ɑ c=k

trigram:
- 6 · **ardvarc** /aardvark/ · root a=ɑ r=r d=d v=v a=ɑ r=r c=k
- 2540 · **annecs** /annex/ · root a=æ nn=n e=ɛ c=k s=s
- 2926 · **apecs** /apex/ · root a=eɪ p=p e=ɛ c=k s=s
- 2927 · **apecs** /apex/ · root a=eɪ p=p e=ɛ c=k s=s
- 2928 · **apecs** /apex/ · root a=eɪ p=p e=ɛ c=k s=s

### hard-c:ck-not-after-short

Rules: `hardLetter:hard-c (onlyAfterShortVowel)`. A `ck` group for /k/ that does not follow a single short-vowel letter (`yarck`, `eack`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 62544 (0.00%) | 4 / 62544 (0.01%) | – |

legacy:
- 14284 · **cuckoos** /cuckoos/ · root c=k u=u ck=k oo=u s=z
- 14285 · **cuckoos** /cuckoos/ · root c=k u=u ck=k oo=u s=z
- 14286 · **cuckoos** /cuckoos/ · root c=k u=u ck=k oo=u s=z

trigram:
- 10779 · **clotheck** /cloak/ · root c=k l=l othe=əʊ ck=k
- 14284 · **cuckoos** /cuckoos/ · root c=k u=u ck=k oo=u s=z
- 14285 · **cuckoos** /cuckoos/ · root c=k u=u ck=k oo=u s=z
- 14286 · **cuckoos** /cuckoos/ · root c=k u=u ck=k oo=u s=z

### soft-c:before-a-o-u

Rules: `letterContext:soft-c`, `drop-silent-e (ce before -able)`. A `c` or `sc` group for /s/ followed by a, o or u, in the root or by the suffix's first letter (`canc·able`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 62544 (0.01%) | 4 / 62544 (0.01%) | – |

legacy:
- 21427 · **facade** /facade/ · root f=f a=ə c=s a=ɑ de=d
- 21428 · **facade** /facade/ · root f=f a=ə c=s a=ɑ de=d
- 21429 · **facade** /facade/ · root f=f a=ə c=s a=ɑ de=d
- 29770 · **inexplicable** /inexplicable/ · root i=ɪ n=n e=ə x=k+s p=p l=l i=ɪ c=s a=ə b=b le=ə+l
- 29771 · **inexplicable** /inexplicable/ · root i=ɪ n=n e=ə x=k+s p=p l=l i=ɪ c=s a=ə b=b le=ə+l

trigram:
- 21427 · **facade** /facade/ · root f=f a=ə c=s a=ɑ de=d
- 21428 · **facade** /facade/ · root f=f a=ə c=s a=ɑ de=d
- 21429 · **facade** /facade/ · root f=f a=ə c=s a=ɑ de=d
- 29772 · **inexplicable** /inexplicable/ · root i=ɪ n=n e=ə x=k+s p=p l=l i=ɪ c=s a=ə b=b le=ə+l

### hard-c-onset:k-before-ei-er

Rules: `letterContext:hard-c-onset`. Onset /k/ before /eɪ/ or /ɚ/ whose vowel is written with a, o or u: share spelled `k` rather than `c` (`kader` against `cader`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 39 / 915 (4.3%) | 43 / 911 (4.7%) | – |

legacy:
- 9817 · **cheapskate** /cheapskate/ · root ch=tʃ ea=i: p=p s=s k=k a=eɪ te=t
- 9818 · **cheapskate** /cheapskate/ · root ch=tʃ ea=i: p=p s=s k=k a=eɪ te=t
- 9819 · **cheapskate** /cheapskate/ · root ch=tʃ ea=i: p=p s=s k=k a=eɪ te=t
- 18094 · **drunkard** /drunkard/ · root d=d r=r u=ʌ n=ŋ k=k ar=ɚ d=d
- 18095 · **drunkard** /drunkard/ · root d=d r=r u=ʌ n=ŋ k=k ar=ɚ d=d

trigram:
- 3274 · **arkade** /arcade/ · root a=ɑ r=r k=k a=eɪ de=d
- 8349 · **kache** /cake/ · root k=k a=eɪ che=k
- 8676 · **kapability** /capability/ · root k=k a=eɪ p=p a=ə b=b i=ɪ l=l i=ə t=t y=i:
- 8689 · **kap** /cape/ · root k=k a=eɪ p=p
- 8719 · **kapon** /capon/ · root k=k a=eɪ p=p o=ɑ n=n

### hard-g:g-before-e-i-y

Rules: `orthographicRepair:hard-g-silent-u`. A `g` group for /g/ followed by e, i or y inside the root (`gerk` for /gɚk/). English has these (`get`, `give`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 342 / 62544 (0.55%) | 335 / 62544 (0.54%) | – |

legacy:
- 1945 · **altogether** /altogether/ · root a=ɔ l=l t=t o=ə g=g e=ɛ th=ð er=ɚ
- 1946 · **altogether** /altogether/ · root a=ɔ l=l t=t o=ə g=g e=ɛ th=ð er=ɚ
- 1947 · **altogether** /altogether/ · root a=ɔ l=l t=t o=ə g=g e=ɛ th=ð er=ɚ
- 2434 · **anger** /anger/ · root a=æ n=ŋ g=g er=ɚ
- 2435 · **anger** /anger/ · root a=æ n=ŋ g=g er=ɚ

trigram:
- 1276 · **ager** /agar/ · root a=eɪ g=g er=ɚ
- 1945 · **altogether** /altogether/ · root a=ɔ l=l t=t o=ə g=g e=ɛ th=ð er=ɚ
- 1946 · **altogether** /altogether/ · root a=ɔ l=l t=t o=ə g=g e=ɛ th=ð er=ɚ
- 1947 · **altogether** /altogether/ · root a=ɔ l=l t=t o=ə g=g e=ɛ th=ð er=ɚ
- 2434 · **anger** /anger/ · root a=æ n=ŋ g=g er=ɚ

### hard-g:u-after-ng

Rules: `orthographicRepair:hard-g-silent-u`, `#550`. A `u` that spells no sound right after an `ng` group for /ŋ/ (`hanguive`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 3 / 62544 (0.00%) | 3 / 62544 (0.00%) | – |

legacy:
- 16780 · **dingus** /dingus/ · root d=d i=ɪ ng=ŋ u=g+ɪ s=s
- 16781 · **dingus** /dingus/ · root d=d i=ɪ ng=ŋ u=g+ɪ s=s
- 16782 · **dingus** /dingus/ · root d=d i=ɪ ng=ŋ u=g+ɪ s=s

trigram:
- 16780 · **dingus** /dingus/ · root d=d i=ɪ ng=ŋ u=g+ɪ s=s
- 16781 · **dingus** /dingus/ · root d=d i=ɪ ng=ŋ u=g+ɪ s=s
- 16782 · **dingus** /dingus/ · root d=d i=ɪ ng=ŋ u=g+ɪ s=s

### soft-g:before-a-o-u

Rules: `(none today)`, `#504`. A `g` group for /dʒ/ or /ʒ/ followed by a, o or u in the root (`gack` for /dʒæk/).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 6 / 62544 (0.01%) | 7 / 62544 (0.01%) | – |

legacy:
- 1633 · **algae** /algae/ · root a=æ l=l g=dʒ ae=i:
- 1634 · **algae** /algae/ · root a=æ l=l g=dʒ ae=i:
- 1635 · **algae** /algae/ · root a=æ l=l g=dʒ ae=i:
- 34837 · **margarine** /margarine/ · root m=m a=ɑ r=r g=dʒ ar=ɚ i=ə ne=n
- 34838 · **margarine** /margarine/ · root m=m a=ɑ r=r g=dʒ ar=ɚ i=ə ne=n

trigram:
- 1634 · **algae** /algae/ · root a=æ l=l g=dʒ ae=i:
- 1635 · **algae** /algae/ · root a=æ l=l g=dʒ ae=i:
- 2278 · **analgaesic** /analgesic/ · root a=æ n=n a=ə l=l g=dʒ ae=i: s=s i=ɪ c=k
- 23329 · **forgary** /forgery/ · root f=f o=ɔ r=r g=dʒ ar=ɚ y=i:
- 34838 · **margarin** /margarine/ · root m=m a=ɑ r=r g=dʒ ar=ɚ i=ə n=n

## Doubling

### doubling:final-fslzk

Rules: `selection doubling (finalDoublingOnly)`, `hardLetter:hard-c (ck)`. One-syllable root, short vowel /æ ɛ ɪ ʌ ʊ ɑ ɔ/, one coda sound /f s l z k/: share written doubled (`ff ss ll zz ck`: `staff`, `kiss`, `bell`, `back`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 744 / 1062 (70.06%) | 615 / 1072 (57.37%) | – |

legacy:
- 1705 · **all** /all/ · root a=ɔ ll=l
- 1706 · **all** /all/ · root a=ɔ ll=l
- 1707 · **all** /all/ · root a=ɔ ll=l
- 3727 · **ass** /ass/ · root a=æ ss=s
- 3728 · **ass** /ass/ · root a=æ ss=s

trigram:
- 1706 · **all** /all/ · root a=ɔ ll=l
- 3728 · **ass** /ass/ · root a=æ ss=s
- 3729 · **ass** /ass/ · root a=æ ss=s
- 4585 · **back** /back/ · root b=b a=æ ck=k
- 4586 · **back** /back/ · root b=b a=æ ck=k

### doubling:medial-onset

Rules: `selection doubling`, `medialOnsetDoubling`, `#517`. Inside the root, after a stressed open syllable with /æ ɛ ɪ ʌ/ written with one vowel letter, a single onset /b d f g l m n p s t/: share doubled (`letter`, `happy`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 2964 / 9219 (32.15%) | 2766 / 9228 (29.97%) | – |

legacy:
- 28 · **abbey** /abbey/ · root a=æ bb=b ey=i:
- 29 · **abbey** /abbey/ · root a=æ bb=b ey=i:
- 30 · **abbey** /abbey/ · root a=æ bb=b ey=i:
- 31 · **abbot** /abbot/ · root a=æ bb=b o=ə t=t
- 32 · **abbot** /abbot/ · root a=æ bb=b o=ə t=t

trigram:
- 28 · **abby** /abbey/ · root a=æ bb=b y=i:
- 30 · **abby** /abbey/ · root a=æ bb=b y=i:
- 130 · **abbolition** /abolition/ · root a=æ bb=b o=ə l=l i=ɪ ti=ʃ o=ə n=n
- 131 · **abbalition** /abolition/ · root a=æ bb=b a=ə l=l i=ɪ ti=ʃ o=ə n=n
- 318 · **accelloration** /acceleration/ · root a=æ c=k c=s e=ɛ ll=l or=ɚ a=eɪ ti=ʃ o=ə n=n

### doubling:medial-closure

Rules: `medialClosureSpelling`. Same sites with /k tʃ dʒ/: share written `ck`, `tch` or `dg(e)` (`jacket`, `kitchen`, `budget`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| positions | 447 / 1221 (36.61%) | 409 / 1220 (33.52%) | – |

legacy:
- 3013 · **apparatchik** /apparatchik/ · root a=æ pp=p ar=ɚ a=æ tch=tʃ i=ɪ k=k
- 3014 · **apparatchik** /apparatchik/ · root a=æ pp=p ar=ɚ a=æ tch=tʃ i=ɪ k=k
- 3015 · **apparatchik** /apparatchik/ · root a=æ pp=p ar=ɚ a=æ tch=tʃ i=ɪ k=k
- 4588 · **backache** /backache/ · root b=b a=æ ck=k a=eɪ che=k
- 4589 · **backache** /backache/ · root b=b a=æ ck=k a=eɪ che=k

trigram:
- 1865 · **alpacka** /alpaca/ · root a=æ l=l p=p a=æ ck=k a=ə
- 3013 · **apparatchic** /apparatchik/ · root a=æ pp=p ar=ɚ a=æ tch=tʃ i=ɪ c=k
- 3014 · **apparatchik** /apparatchik/ · root a=æ pp=p ar=ɚ a=æ tch=tʃ i=ɪ k=k
- 3015 · **apparatchik** /apparatchik/ · root a=æ pp=p ar=ɚ a=æ tch=tʃ i=ɪ k=k
- 4565 · **backaloreate** /baccalaureate/ · root b=b a=æ ck=k a=ə l=l o=ɔ r=r ea=i: te=ə+t

### doubling:after-vowel-group

Rules: `doubling: neverDoubleAfter ea, nucleus-ends-consonant-letter`. A doubled consonant group (`tt`, `ss`, `ck`, …) right after a vowel group of two or more letters (`headd`, `fairr`, `burrn`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 69 / 62544 (0.11%) | 86 / 62544 (0.14%) | – |

legacy:
- 193 · **abscess** /abscess/ · root a=æ b=b s=s ce=ɛ ss=s
- 194 · **abscess** /abscess/ · root a=æ b=b s=s ce=ɛ ss=s
- 195 · **abscess** /abscess/ · root a=æ b=b s=s ce=ɛ ss=s
- 4294 · **autoimmune** /autoimmune/ · root au=ɔ t=t oi=ɔɪ mm=m u=j+u ne=n
- 4295 · **autoimmune** /autoimmune/ · root au=ɔ t=t oi=ɔɪ mm=m u=j+u ne=n

trigram:
- 193 · **abscess** /abscess/ · root a=æ b=b s=s ce=ɛ ss=s
- 194 · **abscess** /abscess/ · root a=æ b=b s=s ce=ɛ ss=s
- 195 · **abscess** /abscess/ · root a=æ b=b s=s ce=ɛ ss=s
- 4294 · **autoimmun** /autoimmune/ · root au=ɔ t=t oi=ɔɪ mm=m u=j+u n=n
- 4295 · **autoimmune** /autoimmune/ · root au=ɔ t=t oi=ɔɪ mm=m u=j+u ne=n

### doubling:two-or-more

Rules: `doubling maxPerWord 1`. Root has two or more doubled consonant groups (`ll`, `ss`, `ck`, `tt`, …): `committee`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 399 / 62544 (0.64%) | 413 / 62544 (0.66%) | – |

legacy:
- 382 · **accommodate** /accommodate/ · root a=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ te=t
- 383 · **accommodate** /accommodate/ · root a=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ te=t
- 384 · **accommodate** /accommodate/ · root a=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ te=t
- 385 · **accommodation** /accommodation/ · root a=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ ti=ʃ o=ə n=n
- 386 · **accommodation** /accommodation/ · root a=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ ti=ʃ o=ə n=n

trigram:
- 351 · **accessibillity** /accessibility/ · root a=æ c=k c=s e=ɛ ss=s i=ə b=b i=ɪ ll=l i=ɪ t=t y=i:
- 370 · **acclammation** /acclamation/ · root a=æ cc=k l=l a=ə mm=m a=eɪ ti=ʃ o=ə n=n
- 375 · **acclammate** /acclimate/ · root a=æ cc=k l=l a=ə mm=m a=eɪ te=t
- 377 · **acclammation** /acclimation/ · root a=æ cc=k l=l a=ə mm=m a=eɪ ti=ʃ o=ə n=n
- 382 · **occommodate** /accommodate/ · root o=ə cc=k o=ɑ mm=m o=ə d=d a=eɪ te=t

### doubling:final-bdg

Rules: `doubling neverDoubleFinal b d g`. Root ends in `bb`, `dd` or `gg`.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 12 / 62544 (0.02%) | 19 / 62544 (0.03%) | – |

legacy:
- 712 · **add** /add/ · root a=æ dd=d
- 713 · **add** /add/ · root a=æ dd=d
- 714 · **add** /add/ · root a=æ dd=d
- 18514 · **ebb** /ebb/ · root e=ɛ bb=b
- 18515 · **ebb** /ebb/ · root e=ɛ bb=b

trigram:
- 5557 · **begg** /beg/ · root b=b e=ɛ gg=g
- 5558 · **begg** /beg/ · root b=b e=ɛ gg=g
- 5559 · **begg** /beg/ · root b=b e=ɛ gg=g
- 7005 · **bootlegg** /bootleg/ · root b=b oo=u t=t l=l e=ɛ gg=g
- 8294 · **cadd** /cad/ · root c=k a=æ dd=d

### doubling:before-consonant

Rules: `doubling coda-before-consonant guard`. A doubled consonant letter pair followed by another consonant letter inside the root (`nnt`, `lld`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 1293 / 62544 (2.07%) | 1359 / 62544 (2.17%) | – |

legacy:
- 34 · **abbreviate** /abbreviate/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ te=t
- 35 · **abbreviate** /abbreviate/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ te=t
- 36 · **abbreviate** /abbreviate/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ te=t
- 37 · **abbreviation** /abbreviation/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ ti=ʃ o=ə n=n
- 38 · **abbreviation** /abbreviation/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ ti=ʃ o=ə n=n

trigram:
- 12 · **abacchas** /abacus/ · root a=æ b=b a=ə cch=k a=ə s=s
- 34 · **abbreviate** /abbreviate/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ te=t
- 35 · **abbreviate** /abbreviate/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ te=t
- 36 · **abbreviate** /abbreviate/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ te=t
- 37 · **abbreviation** /abbreviation/ · root a=ə bb=b r=r e=i: v=v i=i: a=eɪ ti=ʃ o=ə n=n

## Spelling budgets

### budget:vowel-run-root

Rules: `maxVowelLetters 2`, `spellingBudget:respell`. Three or more vowel letters in a row in the root (a e i o u; y not counted).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 801 / 62544 (1.28%) | 835 / 62544 (1.34%) | – |

legacy:
- 556 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 557 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 558 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 559 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s
- 560 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s

trigram:
- 556 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 557 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 558 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 559 · **acquaintence** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t e=ə n=n ce=s
- 560 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s

### budget:consonant-run-root

Rules: `maxConsonantLetters 4`, `maxConsonantGraphemes 4`, `spellingBudget:respell`. Five or more consonant letters in a row in the root.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 477 / 62544 (0.76%) | 502 / 62544 (0.80%) | – |

legacy:
- 2092 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- 2093 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- 2094 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- 2464 · **angstrom** /angstrom/ · root a=æ ng=ŋ s=s t=t r=r o=ə m=m
- 2465 · **angstrom** /angstrom/ · root a=æ ng=ŋ s=s t=t r=r o=ə m=m

trigram:
- 208 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 209 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 210 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 625 · **accrylic** /acrylic/ · root a=ə cc=k r=r y=ɪ l=l i=ɪ c=k
- 2092 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t

### budget:final-consonants-root

Rules: `maxFinalConsonantLetters 3`. Four or more consonant letters at the end of the root.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 615 / 62544 (0.98%) | 616 / 62544 (0.98%) | – |

legacy:
- 286 · **abyss** /abyss/ · root a=ə b=b y=ɪ ss=s
- 287 · **abyss** /abyss/ · root a=ə b=b y=ɪ ss=s
- 288 · **abyss** /abyss/ · root a=ə b=b y=ɪ ss=s
- 1543 · **airworthy** /airworthy/ · root ai=ɛ r=r w=w or=ɚ th=ð y=i:
- 1544 · **airworthy** /airworthy/ · root ai=ɛ r=r w=w or=ɚ th=ð y=i:

trigram:
- 208 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 209 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 210 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 288 · **abyss** /abyss/ · root a=ə b=b y=ɪ ss=s
- 885 · **admittiddly** /admittedly/ · root a=æ d=d m=m i=ɪ tt=t i=ɪ dd=d l=l y=i:

### budget:vowel-run-word

Rules: `(join) no rule`. Three or more vowel letters in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 801 / 62544 (1.28%) | 835 / 62544 (1.34%) | – |

legacy:
- 556 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 557 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 558 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 559 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s
- 560 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s

trigram:
- 556 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 557 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 558 · **acquaint** /acquaint/ · root a=ə c=k qu=w ai=eɪ n=n t=t
- 559 · **acquaintence** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t e=ə n=n ce=s
- 560 · **acquaintance** /acquaintance/ · root a=ə c=k qu=w ai=eɪ n=n t=t a=ə n=n ce=s

### budget:consonant-run-word

Rules: `consonant-letter cap at the join`. Five or more consonant letters in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 477 / 62544 (0.76%) | 502 / 62544 (0.80%) | – |

legacy:
- 2092 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- 2093 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- 2094 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t
- 2464 · **angstrom** /angstrom/ · root a=æ ng=ŋ s=s t=t r=r o=ə m=m
- 2465 · **angstrom** /angstrom/ · root a=æ ng=ŋ s=s t=t r=r o=ə m=m

trigram:
- 208 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 209 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 210 · **absynth** /absinthe/ · root a=æ b=b s=s y=ɪ n=n th=θ
- 625 · **accrylic** /acrylic/ · root a=ə cc=k r=r y=ɪ l=l i=ɪ c=k
- 2092 · **amethyst** /amethyst/ · root a=æ m=m e=ɪ th=θ y=ɪ s=s t=t

## Junction and letter repairs

### junction:lost-sound

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`, `iw-to-w`, `uw-to-w`, `iy-to-y`. A root sound left with no letters of its own (a deleted vowel or consonant).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### junction:same-letter-two-sounds

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`. Two adjacent letter groups for different sounds where the first ends with the letter the second starts with (`c·c` /k s/ as in `accent`, `e·e`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 282 / 62544 (0.45%) | 277 / 62544 (0.44%) | – |

legacy:
- 310 · **accede** /accede/ · root a=æ c=k c=s e=i: de=d
- 311 · **accede** /accede/ · root a=æ c=k c=s e=i: de=d
- 312 · **accede** /accede/ · root a=æ c=k c=s e=i: de=d
- 313 · **accelerate** /accelerate/ · root a=æ c=k c=s e=ɛ l=l er=ɚ a=eɪ te=t
- 314 · **accelerate** /accelerate/ · root a=æ c=k c=s e=ɛ l=l er=ɚ a=eɪ te=t

trigram:
- 310 · **accede** /accede/ · root a=æ c=k c=s e=i: de=d
- 311 · **acceed** /accede/ · root a=æ c=k c=s ee=i: d=d
- 312 · **acceed** /accede/ · root a=æ c=k c=s ee=i: d=d
- 313 · **accelerate** /accelerate/ · root a=æ c=k c=s e=ɛ l=l er=ɚ a=eɪ te=t
- 314 · **accelerate** /accelerate/ · root a=æ c=k c=s e=ɛ l=l er=ɚ a=eɪ te=t

### junction:tripled-letter

Rules: `deduplicateSyllableJoin`, `deduplicateAdjacentLetters`. The same letter three times in a row in the root (`birgeeer`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 62544 (0.00%) | 0 / 62544 (0.00%) | – |

### junction:false-digraph-h

Rules: `(none today)`, `#514`. A consonant group ending in s, c, t, p or g, then an `h` group for /h/: the pair reads as `sh`, `ch`, `th`, `ph`, `gh` (`wosheek` /wɑz.hi:k/).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 156 / 62544 (0.25%) | 157 / 62544 (0.25%) | – |

legacy:
- 967 · **adulthood** /adulthood/ · root a=ə d=d u=ʌ l=l t=t h=h oo=ʊ d=d
- 968 · **adulthood** /adulthood/ · root a=ə d=d u=ʌ l=l t=t h=h oo=ʊ d=d
- 969 · **adulthood** /adulthood/ · root a=ə d=d u=ʌ l=l t=t h=h oo=ʊ d=d
- 2674 · **anthill** /anthill/ · root a=æ n=n t=t h=h i=ɪ ll=l
- 2675 · **anthill** /anthill/ · root a=æ n=n t=t h=h i=ɪ ll=l

trigram:
- 967 · **adulthood** /adulthood/ · root a=ə d=d u=ʌ l=l t=t h=h oo=ʊ d=d
- 968 · **adulthood** /adulthood/ · root a=ə d=d u=ʌ l=l t=t h=h oo=ʊ d=d
- 969 · **adulthood** /adulthood/ · root a=ə d=d u=ʌ l=l t=t h=h oo=ʊ d=d
- 2674 · **anthill** /anthill/ · root a=æ n=n t=t h=h i=ɪ ll=l
- 2675 · **anthill** /anthill/ · root a=æ n=n t=t h=h i=ɪ ll=l

## Joins

### join-fires:y-to-i

Rules: `y-to-i`. Affixed words where `y-to-i` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:suffix-spelled-es

Rules: `suffix-spelled-es`. Affixed words where `suffix-spelled-es` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:drop-silent-e:final-e

Rules: `drop-silent-e:final-e`. Affixed words where `drop-silent-e:final-e` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:drop-silent-e:closed

Rules: `drop-silent-e:closed`. Affixed words where `drop-silent-e:closed` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:double-consonant

Rules: `double-consonant`. Affixed words where `double-consonant` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:double-voiceless-s

Rules: `double-voiceless-s`. Affixed words where `double-voiceless-s` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:voiced-s-to-zz

Rules: `voiced-s-to-zz`. Affixed words where `voiced-s-to-zz` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:hard-c-to-ck

Rules: `hard-c-to-ck`. Affixed words where `hard-c-to-ck` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:unstressed-ic-to-ick

Rules: `unstressed-ic-to-ick`. Affixed words where `unstressed-ic-to-ick` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:collapse-triple-letter

Rules: `collapse-triple-letter`. Affixed words where `collapse-triple-letter` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:ity-velar-softening

Rules: `ity-velar-softening`. Affixed words where `ity-velar-softening` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:ity-diphthong-flattening

Rules: `ity-diphthong-flattening`. Affixed words where `ity-diphthong-flattening` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:budget-exceeded-cap-skipped

Rules: `budget-exceeded-cap-skipped`. Affixed words where `budget-exceeded-cap-skipped` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join-fires:consonant-letter-cap

Rules: `consonant-letter-cap`. Affixed words where `consonant-letter-cap` fired after the writer.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:e-dropped-from-vowel

Rules: `drop-silent-e:final-e`. The join's drop-e took an e that is part of a vowel's letters (`nakee`+`ed` → `naked`, `sishue`+`ing` → `sishuing`). Groups ending in `re` (`ure`, `ere` for /ɚ/) are left to the next row or left out, since `cured` is English.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:e-dropped-from-re

Rules: `drop-silent-e:final-e`, `#549`. The join's drop-e took the e of an `re` group for /ɚ/ after a consonant letter (`mabre`+`ing` → `mabring`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:soft-ge-before-a-o-u

Rules: `drop-silent-e:final-e`, `#545`, `#504`. The join's drop-e took the e of a `ge`/`dge` group for /dʒ/ (or `ce` for /s/) before a, o or u (`sige`+`al` → `sigal`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:silent-e-kept

Rules: `drop-silent-e:closed`. A consonant group ending in a silent e kept before a vowel suffix (`bake`+`ing` left as `bakeing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:y-left-before-suffix

Rules: `y-to-i`, `silentE:swap (ye)`. Root still ends in consonant + y before a suffix that does not start with i (`gry`+`ed`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:ii

Rules: `y-to-i`, `no-final-i`. Root ends in i and the suffix starts with i (`thrai`+`ing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:doubled-vowel-group-letter

Rules: `double-consonant`, `double-voiceless-s`, `voiced-s-to-zz`. A join doubling copied the last letter of a vowel group (`wer`+`ing` → `werring`; `ir`, `ur`, `or` for /ɚ/). English does this after stressed /ɚ/ (`stirring`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:doubled-after-group

Rules: `double-consonant`. A join doubling after a vowel written with two or more letters, or inside a consonant group of two or more letters (`colon`+`ed` → `colonned` with `olo`=/ɚ/; `ffe`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:tripled-letter

Rules: `collapse-triple-letter`. The same letter three times in a row in the finished word.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:ity-letters-kept

Rules: `ity-velar-softening`, `ity-diphthong-flattening`. An `-ity` rule changed the root's sound but found no letters to change.

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

### join:three-vowels

Rules: `(none)`. Three or more vowel letters across the root–suffix join (`spau`+`ed`, `ritia`+`ing`).

| | legacy | trigram | dictionary |
|---|---|---|---|
| words | 0 / 0 (–) | 0 / 0 (–) | – |

## Legacy: words where each named edit fired (trace, `baseSpelling.edits`)

| edit | words |
|---|---:|

## Legacy: doubling at selection (trace, `graphemeSelections[].doubling.result`)

| sound:form | words |
|---|---:|
