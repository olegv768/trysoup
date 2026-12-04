let graphemes: Intl.Segmenter | null | undefined;

/** The text as the reader sees its characters: an accented letter or a joined emoji stays one piece. */
function split(text: string): string[] {
  if (graphemes === undefined) {
    graphemes =
      typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  }
  return graphemes ? Array.from(graphemes.segment(text), (part) => part.segment) : [...text];
}

/**
 * A name's initial, for a monogram: its first letter or digit (quotes and symbols in front are
 * skipped), in capitals where the script has them. A capital that would become two letters
 * ("ß" to "SS") stays as written. Empty only for an empty name.
 */
export function initial(name: string): string {
  const parts = split(name.trim());
  const first = parts.find((part) => /[\p{L}\p{N}]/u.test(part)) ?? parts[0] ?? '';
  const upper = first.toLocaleUpperCase();
  return [...upper].length === [...first].length ? upper : first;
}
