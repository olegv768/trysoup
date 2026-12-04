import type { Company, DataImage, DataLink, Feature, Highlight, Project, Site } from './types';
import { resolveImageUrl, safeLinkUrl } from './safe-url';
import { statusInfo } from './status';

type Json = Record<string, unknown>;

/**
 * Turns whatever site.json contains into a predictable Site.
 * `baseUrl` is the address of site.json itself: image paths are relative to it.
 * Throws only when the file has no company name, the one field we cannot do without.
 */
export function normalizeSite(raw: unknown, baseUrl: string): Site {
  const root = asObject(raw);
  const company = normalizeCompany(asObject(root?.company));
  if (!company) throw new Error('site.json has no company name');

  // Ids are addresses (#/projects/<id>): two projects cannot share one, so the first keeps it.
  const seen = new Set<string>();
  const projects: Project[] = [];
  for (const item of asList(root?.projects)) {
    const project = normalizeProject(asObject(item), baseUrl);
    if (!project || seen.has(project.id)) continue;
    seen.add(project.id);
    projects.push(project);
  }

  return { company, projects: sortProjects(projects) };
}

function normalizeCompany(raw: Json | undefined): Company | undefined {
  const name = text(raw?.name);
  if (!raw || !name) return undefined;
  return {
    name,
    tagline: text(raw.tagline),
    about: paragraphs(raw.about),
    email: email(asObject(raw.contact)?.email),
    links: links(raw.links),
  };
}

function normalizeProject(raw: Json | undefined, baseUrl: string): Project | undefined {
  const id = text(raw?.id);
  const name = text(raw?.name);
  if (!raw || !id || !name) return undefined;
  // A project that names itself as its parent belongs to nothing.
  const parent = text(raw.parent);

  return {
    id,
    name,
    status: text(raw.status) ?? '',
    statusNote: text(raw.status_note),
    tagline: text(raw.tagline),
    summary: text(raw.summary),
    description: paragraphs(raw.description),
    audience: text(raw.audience),
    category: text(raw.category),
    tags: uniqueTags(raw.tags),
    license: text(raw.license),
    install: text(raw.install),
    links: links(raw.links),
    highlights: highlights(raw.highlights),
    features: features(raw.features),
    image: image(raw.image, baseUrl),
    parent: parent === id ? undefined : parent,
    featured: raw.featured === true,
    updated: text(raw.updated),
  };
}

/** Known statuses first (usable today on top), then featured, then most recently updated. */
export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort(
    (a, b) =>
      statusInfo(a.status).rank - statusInfo(b.status).rank ||
      Number(b.featured) - Number(a.featured) ||
      (b.updated ?? '').localeCompare(a.updated ?? '') ||
      a.name.localeCompare(b.name),
  );
}

// ---- field helpers ----------------------------------------------------------

function asObject(value: unknown): Json | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : undefined;
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** Non-empty trimmed text. Numbers are accepted and turned into text; everything else is absent. */
export function text(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

/**
 * Splits on empty lines; single line breaks stay inside a paragraph.
 * A list of strings is accepted too, so such data is shown rather than dropped.
 */
export function paragraphs(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(paragraphs);
  const full = text(value);
  if (!full) return [];
  return full
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function uniqueTags(value: unknown): string[] {
  // Tags that differ only in case are one tag: the first spelling is kept.
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of asList(value)) {
    const tag = text(item);
    const key = tag?.toLocaleLowerCase();
    if (!tag || !key || seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
}

function email(value: unknown): Company['email'] {
  const address = text(value);
  return address ? { address, href: safeLinkUrl(`mailto:${address}`) } : undefined;
}

function links(value: unknown): DataLink[] {
  const result: DataLink[] = [];
  for (const item of asList(value)) {
    const raw = asObject(item);
    const url = text(raw?.url);
    const label = text(raw?.label) ?? url;
    if (!label) continue;
    result.push({ kind: text(raw?.kind) ?? 'other', label, href: url ? safeLinkUrl(url) : undefined });
  }
  return result;
}

function highlights(value: unknown): Highlight[] {
  const result: Highlight[] = [];
  for (const item of asList(value)) {
    const raw = asObject(item);
    const highlightValue = text(raw?.value);
    if (highlightValue) result.push({ value: highlightValue, label: text(raw?.label) });
  }
  return result;
}

function features(value: unknown): Feature[] {
  const result: Feature[] = [];
  for (const item of asList(value)) {
    const raw = asObject(item);
    const feature = { title: text(raw?.title), text: text(raw?.text) };
    if (feature.title || feature.text) result.push(feature);
  }
  return result;
}

function image(value: unknown, baseUrl: string): DataImage | undefined {
  const path = text(value);
  const url = path ? resolveImageUrl(path, baseUrl) : undefined;
  if (!url) return undefined;
  return { url: url.href, local: url.origin === new URL(baseUrl).origin };
}
