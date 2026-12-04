import { useEffect, useRef, useState } from 'preact/hooks';

type CopyState = 'idle' | 'copied' | 'failed';

export function InstallCommand({ command }: { command: string }) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setState('copied');
    } catch {
      setState('failed');
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2400);
  };

  return (
    <div class="install">
      <p class="install__label">To install, paste this into a terminal</p>
      {/* Copy stays at the end of the command, also on a phone, so it never reads as a second main button. */}
      <div class="install__row">
        <code dir="ltr" class="install__code">
          {command}
        </code>
        {/* The visible word starts the accessible name, so voice control still finds "Copy". */}
        <button
          type="button"
          class="btn btn--card"
          aria-label={state === 'copied' ? 'Copied install command' : 'Copy install command'}
          onClick={copy}
        >
          {state === 'copied' ? 'Copied' : 'Copy'}
        </button>
      </div>
      <span class="visually-hidden" role="status">
        {state === 'copied'
          ? 'Install command copied'
          : state === 'failed'
            ? 'Could not copy. Select the command and copy it.'
            : ''}
      </span>
    </div>
  );
}
