import { isRealWord, isRude } from '../../demo/grammar/index.js';
import { toForm } from '../../demo/grammar/source.js';

// The word list of the sentences lets these through.
const RUDE_STEMS = /bitch|[bm]oob|clit|foo?k|fu[cgx]|murd|orga[sz]m|pimp|porn|prick|prost|scrot|sex|snog|spa?e?rm|suicid|turd|vag|whor/i;

export const looksRude = text => RUDE_STEMS.test(text);

/**
 * Whether a word may greet visitors. The build puts such words into the page, so they are shown again and
 * again, before anybody has asked for a word. They have to be invented, and not look or sound rude.
 */
export function canGreet(word) {
  const text = word.written.clean.toLowerCase();
  return !isRealWord(text) && !looksRude(text) && !isRude(toForm(word));
}
