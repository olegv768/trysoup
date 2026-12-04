/** Shown before the data arrives, or when it cannot be loaded. */
export function MessageView({ title, busy = false }: { title?: string; busy?: boolean }) {
  return (
    <main aria-busy={busy} class="message">
      {title ? (
        <div class="hero__text">
          <h1 class="headline--long">{title}</h1>
          <div class="actions">
            <button type="button" class="btn btn--ink" onClick={() => location.reload()}>
              Try again
            </button>
          </div>
        </div>
      ) : (
        <p class="visually-hidden">Loading</p>
      )}
    </main>
  );
}
