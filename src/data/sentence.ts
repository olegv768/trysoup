/** Sentence ends in Latin, Arabic and CJK punctuation. */
const SENTENCE_END = /(?<=[.!?。！？؟])\s+|(?<=[。！？])/u;

/**
 * The first sentence of a text, for places that introduce a project in one line
 * (the full text is always shown on the card and the project page).
 * Text without a sentence end is returned whole.
 */
export function firstSentence(text: string): string {
  const [first] = text.split(SENTENCE_END);
  return (first ?? text).trim() || text;
}
