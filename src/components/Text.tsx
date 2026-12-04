import { firstSentence } from '../data/sentence';
/** Paragraphs from the data. `dir="auto"` lets right-to-left text read correctly. */
export function Paragraphs({ items, class: className }: { items: string[]; class?: string }) {
  if (items.length === 0) return null;
  return (
    <div class={className}>
      {items.map((paragraph, index) => (
        <p key={index} dir="auto">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

/** A first sentence longer than this reads as a paragraph, not a line, and is not set as the lede. */
const LEDE_CHARS = 200;

/**
 * A summary with its first sentence set as the lede: what the project is, at a glance; the rest
 * follows in a softer ink. A summary of one sentence is all lede. The text itself is unchanged.
 */
export function LedeText({ text }: { text: string }) {
  const first = firstSentence(text);
  if (!text.startsWith(first) || [...first].length > LEDE_CHARS) return <>{text}</>;
  if (first === text) return <span class="lede">{text}</span>;
  return (
    <>
      <span class="lede">{first}</span>
      {text.slice(first.length)}
    </>
  );
}
