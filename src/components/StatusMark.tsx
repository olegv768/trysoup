import { statusInfo } from '../data/status';

/**
 * A pill with one dot colour per status (status.css). "Ready to use" is also tinted, so usable
 * projects stand out; `lead` sets it larger at the head of a project page.
 */
export function StatusMark({ status, lead = false }: { status: string; lead?: boolean }) {
  const info = statusInfo(status);
  if (info.tone === 'ready') return <span class={lead ? 'stamp stamp--lead' : 'stamp'}>{info.label}</span>;
  return (
    <span dir="auto" class={`tag tag--${info.tone}`}>
      {info.label}
    </span>
  );
}

/** A quiet word, so the status stays the loudest mark on the card. */
export function FeaturedMark() {
  return <span class="featured-mark">Featured</span>;
}
