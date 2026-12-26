import { isRealWord, isRude } from '../../demo/grammar/index.js';
import { toForm } from '../../demo/grammar/source.js';

// The word list of the sentences lets these through.
const RUDE_STEMS = /arse|bitch|black|[bm]oob|cissy|clit|coom|fark|fick|foo?k|fu[cgmx]|minge|murd|nobs|orga[sz]m|ped[eo]|pen[io][rs]|pimp|pis[st]|porn|prick|prost|scrot|sex|shat|snog|spa?e?rm|squirt|str[iy]p|suicid|syph|turd|vag|whor/i;

export const looksRude = text => RUDE_STEMS.test(text);

/**
 * Whether a word may greet visitors. The build puts such words into the page, so they are shown again and
 * again, before anybody has asked for a word. They have to be invented, and not look or sound rude.
 */
export function canGreet(word) {
  const text = word.written.clean.toLowerCase();
  return !isRealWord(text) && !looksRude(text) && !isRude(toForm(word));
}
