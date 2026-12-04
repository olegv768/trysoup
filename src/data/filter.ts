import type { Project } from './types';
import { statusInfo, type StatusTone } from './status';

export interface ProjectFilter {
  query: string;
  tone: StatusTone | 'all';
  /** One kind as the data names it, or null for every kind (so no kind in the data can mean "all"). */
  category: string | null;
  /** Set from a tag on a project page: only projects carrying that tag. */
  tag: string | null;
}

export const NO_FILTER: ProjectFilter = { query: '', tone: 'all', category: null, tag: null };

/** Lower case, accents removed, so "cafe" finds "Café" and "ё" finds "е". */
export function fold(text: string): string {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}

function searchText(project: Project): string {
  return fold(
    [
      project.name,
      project.tagline,
      project.summary,
      project.audience,
      project.category,
      project.statusNote,
      statusInfo(project.status).label,
      ...project.tags,
    ]
      .filter(Boolean)
      .join('\n'),
  );
}

/** Every word of the query must appear somewhere in the project's visible text. */
export function filterProjects(projects: Project[], filter: ProjectFilter): Project[] {
  const words = fold(filter.query).split(/\s+/).filter(Boolean);
  const tag = filter.tag ? fold(filter.tag) : null;
  return projects.filter(
    (project) =>
      (filter.tone === 'all' || statusInfo(project.status).tone === filter.tone) &&
      (filter.category === null || project.category === filter.category) &&
      (!tag || project.tags.some((t) => fold(t) === tag)) &&
      (words.length === 0 || words.every((word) => searchText(project).includes(word))),
  );
}
