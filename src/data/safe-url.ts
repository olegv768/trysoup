const LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const IMAGE_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Returns the URL only if it is an absolute http, https or mailto address.
 * The URL parser handles case, surrounding spaces and tabs or newlines inside
 * the scheme, so " JavaScript:" or "java\tscript:" are rejected too.
 */
export function safeLinkUrl(raw: string): string | undefined {
  const url = parse(raw);
  return url && LINK_PROTOCOLS.has(url.protocol) ? url.href : undefined;
}

/** Resolves an image path relative to site.json. Only http(s) results are kept. */
export function resolveImageUrl(raw: string, base: string): URL | undefined {
  const url = parse(raw, base);
  return url && IMAGE_PROTOCOLS.has(url.protocol) ? url : undefined;
}

function parse(raw: string, base?: string): URL | undefined {
  try {
    return new URL(raw.trim(), base);
  } catch {
    return undefined;
  }
}
