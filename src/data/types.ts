/**
 * Normalized shape of site.json. Every optional field is either a non-empty
 * value or absent: missing, null, "" and [] in the source all become "absent",
 * so views only ever check `if (field)` / `list.length`.
 */

export interface Site {
  company: Company;
  projects: Project[];
}

export interface Company {
  name: string;
  tagline?: string;
  about: string[];
  /** `href` is set only when the address makes a valid mailto: link. */
  email?: { address: string; href?: string };
  links: DataLink[];
}

export interface Project {
  id: string;
  name: string;
  /** Raw status as given in the data; see status.ts for known values. */
  status: string;
  statusNote?: string;
  tagline?: string;
  summary?: string;
  description: string[];
  audience?: string;
  category?: string;
  tags: string[];
  license?: string;
  install?: string;
  links: DataLink[];
  highlights: Highlight[];
  features: Feature[];
  image?: DataImage;
  parent?: string;
  featured: boolean;
  updated?: string;
}

export interface DataLink {
  kind: string;
  label: string;
  /** Present only for http(s) and mailto URLs. Without it the link renders as plain text. */
  href?: string;
}

export interface Highlight {
  value: string;
  label?: string;
}

export interface Feature {
  title?: string;
  text?: string;
}

export interface DataImage {
  url: string;
  /** Same origin as the page. Only local images are loaded automatically. */
  local: boolean;
}
