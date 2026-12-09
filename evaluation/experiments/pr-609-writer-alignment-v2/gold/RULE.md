# Gold alignment rule (writer-alignment v2 comparison)

166 roots, `gold.tsv`: class, spelling, accepted alignments separated by ` | `.
Classes: c1 (silent-e group takes a digraph's e) 20, c2 (doubled consonant split) 17,
c3 (u takes only /j/) 20, ti 6, swap (swaps that should not fire) 9, small (acqu-,
measure, cashier, exhaust, business) 6, pair (x, u=/j u/, le) 19, ordinary 69 =
every 300th aligned root from index 150 in population order (fixed stride).

Silent-letter rule:
1. Every letter belongs to exactly one pair. A silent letter joins the group of the
   conventional English grapheme it belongs to.
2. Doubled consonant letters for one sound are one group: `ll`, `rr`, `tt`, `cc`, `mm`.
   `ck`, `tch`, `dge`, `kn`, `wr`, `ph`, `ng` are one group.
3. A vowel digraph or trigraph for one vowel is one group: `ea`, `ee`, `ei`, `ey`, `eu`,
   `ie`, `ou`, `ow`, `igh`, `eigh`, `ough`; an r-coloured vowel takes its r: `er`, `ur`,
   `our`, `eur`, `ure`.
4. A final or morpheme-final silent `e` joins the consonant before it (`te`, `ne`, `ve`,
   `ge`). After a vowel letter it joins the vowel (`ee`, `oe`).
5. A silent vowel letter in a syncopated syllable may join either neighbour (`ca·ll` or
   `c·all` in basically; `co·l` or `c·ol` in chocolate), but a doubled consonant stays
   whole. Both readings are accepted.
6. `ti`/`ci` take the `i` only when the `i` has no sound of its own. When CMU gives the
   `i` a vowel (/ʃ i: ə/ in dementia), `t`=/ʃ/ and `i`=/i:/.
7. Where the record format cannot hold the conventional grapheme, the closest
   expressible reading is accepted: final `ue`=/j u/ (a span is one letter) accepts
   `u`=/j/·`e`=/u/ as well as `ue`=/j u/; `zz`=/t s/ in pizza is `z`=/t/·`z`=/s/;
   exhaust is `x`=/g z/·`hau`=/ɔ/.
