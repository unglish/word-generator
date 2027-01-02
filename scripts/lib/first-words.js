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

/** Puts `data` into the empty JSON script that a built page has for it. */
export function injectJson(html, id, data) {
  const [before, after, ...others] = html.split(`<script type="application/json" id="${id}"></script>`);
  if (after === undefined || others.length) throw new Error(`The page needs exactly one empty script with the id ${id}`);
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  return `${before}<script type="application/json" id="${id}">${json}</script>${after}`;
}
