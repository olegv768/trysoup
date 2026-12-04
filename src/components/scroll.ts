/**
 * In-page jumps without touching the hash (the hash is the router).
 * Moves keyboard focus too, so the next Tab continues from the target.
 */
export function jumpTo(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

let pending: string | undefined;

/** From another page: ask the home page to jump to `id` once it has rendered. */
export function jumpAfterNavigation(id: string): void {
  pending = id;
}

/** Called by the home page when it mounts; returns the requested target once. */
export function takePendingJump(): string | undefined {
  const id = pending;
  pending = undefined;
  return id;
}
