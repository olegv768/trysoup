import type { Project } from './types';
import { firstSentence } from './sentence';

/** The text that says what a project is: the plain summary, else the tagline. */
export function leadText(project: Project): string | undefined {
  return project.summary ?? project.tagline;
}

/**
 * The same in one line a newcomer can read: the first sentence of the summary
 * (a tagline is often a slogan in the trade's own words), else the tagline.
 */
export function introLine(project: Project): string | undefined {
  return project.summary ? firstSentence(project.summary) : project.tagline;
}
