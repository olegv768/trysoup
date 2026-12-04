import { useEffect, useState } from 'preact/hooks';

/**
 * Light or dark. With nothing stored the page follows the system setting through CSS alone;
 * a stored choice is applied before first paint by the inline script in index.html.
 * Choosing the mode the system already uses forgets the choice, so the page follows the
 * system again from then on.
 */
export type Mode = 'light' | 'dark';

const KEY = 'mode';
const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)');
const systemMode = (): Mode => (systemQuery().matches ? 'dark' : 'light');

function currentMode(): Mode {
  const set = document.documentElement.dataset.mode;
  return set === 'light' || set === 'dark' ? set : systemMode();
}

function store(mode: Mode | null) {
  try {
    if (mode) localStorage.setItem(KEY, mode);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked; the choice then lasts until the page is closed.
  }
}

export function useMode(): [Mode, () => void] {
  const [mode, setMode] = useState<Mode>(currentMode);

  // Follow the system while the visitor has not chosen.
  useEffect(() => {
    const query = systemQuery();
    const update = () => setMode(currentMode());
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const toggle = () => {
    const next: Mode = mode === 'dark' ? 'light' : 'dark';
    if (next === systemMode()) {
      delete document.documentElement.dataset.mode;
      store(null);
    } else {
      document.documentElement.dataset.mode = next;
      store(next);
    }
    setMode(next);
  };

  return [mode, toggle];
}
