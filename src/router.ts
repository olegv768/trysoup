import { useEffect, useState } from 'preact/hooks';

/** Hash routes only: the judging server has no rewrites. */
export type Route = { name: 'home' } | { name: 'project'; id: string };

export const homeHref = '#/';

export function projectHref(id: string): string {
  return `#/projects/${encodeURIComponent(id)}`;
}

export function parseHash(hash: string): Route {
  const match = /^#\/projects\/([^/?#]+)\/?$/.exec(hash);
  if (match?.[1]) {
    try {
      return { name: 'project', id: decodeURIComponent(match[1]) };
    } catch {
      // Malformed percent-encoding: fall through to the home page.
    }
  }
  return { name: 'home' };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));

  useEffect(() => {
    const update = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return route;
}
