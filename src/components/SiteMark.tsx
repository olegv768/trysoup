/**
 * The site's own mark, kept from the current trysoup.dev: a white slash on an orange rounded
 * square. It is drawn here rather than read from the data, so it is the same whatever company
 * site.json describes; it never names one. Decoration, hidden from assistive technology.
 */
export function SiteMarkShapes({ flat = false }: { flat?: boolean }) {
  return (
    <g class="site-mark">
      <rect class="site-mark__tile" x="0" y="0" width="32" height="32" rx="7" />
      {/* Laid flat on a face drawn in isometric, the tile's diagonal would show level: the slash is
          turned on the face so that on screen it still leans like the mark. */}
      {flat ? (
        <line class="site-mark__slash" x1="13.6" y1="6.5" x2="18.4" y2="25.5" />
      ) : (
        <line class="site-mark__slash" x1="9" y1="23" x2="23" y2="9" />
      )}
    </g>
  );
}

/** The mark on its own, for the header. */
export function SiteMark({ class: className }: { class?: string }) {
  return (
    <svg class={className} viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      <SiteMarkShapes />
    </svg>
  );
}
