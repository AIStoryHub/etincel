/**
 * Folds typographic apostrophes and quotation marks to their ASCII forms
 * before any pattern matching.
 *
 * Every detector and term pattern is written against straight quotes
 * (`it'?s`, `isn'?t`, `don't`), so text pasted from a word processor, a
 * chat window or a phone, which nearly always arrives with curly quotes,
 * used to slip past most phrase checks: "It’s not just X, it’s Y" scored
 * zero. Folding here fixes every pattern at once instead of rewriting each
 * regex with a character class.
 *
 * Each replacement swaps one UTF-16 code unit for one, so the result is
 * exactly as long as the input and every match offset is still a valid
 * index into the caller's original text.
 */

// right/left single quote, reversed quote, modifier apostrophe, prime, fullwidth
const APOSTROPHES = /[\u2018\u2019\u201B\u02BC\u2032\uFF07]/g
// left/right double quote, low and reversed double quote, double prime, fullwidth
const DOUBLE_QUOTES = /[\u201C\u201D\u201E\u201F\u2033\uFF02]/g

export function normalizeTypography(text: string): string {
  return text.replace(APOSTROPHES, "'").replace(DOUBLE_QUOTES, '"')
}
