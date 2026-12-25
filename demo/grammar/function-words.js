// The words this package lifts straight out of English. They carry the grammar, so a
// reader can follow it while every noun, verb, adjective and -ly adverb is invented.
// Each entry is word:stress, one digit per syllable: 1 main stress, 0 none, and "~" for
// a one-syllable word that verse can stress or not.
const LISTS = {
    // Articles first, then the other words that open a noun phrase.
    DET: `the:0 a:0 an:0 this:~ that:~ these:~ those:~ each:~ every:10 either:10 neither:10 some:~ any:10 no:~
    all:~ both:~ half:~ such:~ another:010 enough:01 much:~ many:10 more:~ most:~ few:~ fewer:10 less:~ least:~ several:10
    what:~ which:~ whatever:010 whichever:010`,
    PRON: `i:~ me:~ my:~ mine:~ myself:01 you:~ your:~ yours:~ yourself:01 yourselves:01 he:~ him:~ his:~ himself:01
    she:~ her:~ hers:~ herself:01 it:0 its:0 itself:01 we:~ us:~ our:~ ours:~ ourselves:01 they:~ them:0 their:~ theirs:~ themselves:01
    who:~ whom:~ whose:~ whoever:010 there:~ one:~ ones:~ oneself:01 other:10 others:10 none:~ nothing:10 nobody:100 something:10 somebody:100
    someone:10 anything:100 anybody:1000 anyone:100 everything:100 everybody:1000 everyone:100 those:~ these:~ this:~ that:~ which:~ what:~`,
    ADP: `of:0 in:~ on:~ at:~ by:~ for:~ from:~ to:0 with:~ into:10 onto:10 upon:01 up:~ down:~ out:~ off:~ over:10 under:10
    above:01 below:01 beneath:01 behind:01 beside:01 besides:01 between:01 beyond:01 before:01 after:10 about:01 around:01 across:01
    against:01 along:01 among:01 near:~ past:~ through:~ throughout:01 toward:01 towards:01 within:01 without:01 inside:01 outside:01
    until:01 till:~ since:~ during:10 despite:01 except:01 like:~ unlike:01 than:0 as:0 per:~ via:10`,
    AUX: `be:~ is:~ am:~ are:~ was:~ were:~ been:~ being:10 do:~ does:~ did:~ have:~ has:~ had:~ having:10 will:~ would:~ can:~ could:~
    shall:~ should:~ may:~ might:~ must:~ ought:~ cannot:10 isn't:10 aren't:~ wasn't:10 weren't:~ don't:~ doesn't:10 didn't:10
    haven't:10 hasn't:10 hadn't:10 won't:~ wouldn't:10 can't:~ couldn't:10 shouldn't:10 mustn't:10`,
    PART: `not:~ to:0 's:`,
    CCONJ: `and:0 or:0 but:0 nor:~ yet:~ plus:~`,
    SCONJ: `if:~ because:01 although:01 though:~ while:~ whilst:~ whereas:01 unless:01 whether:10 lest:~ once:~ that:0 as:0 since:~ until:01 before:01 after:10`,
    // Only the short adverbs that place, time or grade other words. -ly adverbs are invented.
    ADV: `so:~ then:~ there:~ here:~ now:~ when:~ where:~ why:~ how:~ very:10 too:~ quite:~ rather:10 almost:10 only:10 just:~ even:10
    also:10 again:01 always:10 never:10 ever:10 often:10 sometimes:10 seldom:10 soon:~ once:~ twice:~ already:010 still:~ yet:~
    away:01 back:~ together:010 apart:01 perhaps:01 maybe:10 instead:01 indeed:01 else:~ otherwise:102 therefore:10 however:010
    everywhere:102 nowhere:10 somewhere:10 anywhere:102 forever:010 whenever:010 wherever:010 as:0 more:~ most:~ less:~ up:~ down:~ out:~ over:10 not:~`,
    NUM: `one:~ two:~ three:~ four:~ five:~ six:~ seven:10 eight:~ nine:~ ten:~ hundred:10 thousand:10`,
};
function build() {
    const words = new Map();
    for (const upos of Object.keys(LISTS)) {
        for (const item of LISTS[upos].trim().split(/\s+/)) {
            const [text = "", stress = ""] = item.split(":");
            const known = words.get(text);
            if (known)
                known.upos.push(upos);
            else
                words.set(text, { text, upos: [upos], stress: stress.replaceAll("2", "0") });
        }
    }
    return words;
}
/** The core English function words, keyed by lower-case spelling. */
export const functionWords = build();
/** The articles: the words the package chooses between by sound. */
export const articles = ["the", "a", "an"];
const plain = (text) => text.toLowerCase().replaceAll("’", "'");
export const functionWord = (text) => functionWords.get(plain(text));
