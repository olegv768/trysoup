import { normalizeSite } from './normalize';
import type { Site } from './types';

export async function loadSite(): Promise<Site> {
  const url = new URL('./site.json', document.baseURI).href;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`site.json: HTTP ${response.status}`);
  return normalizeSite(await response.json(), url);
}
