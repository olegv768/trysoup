import type { Company, Project } from './types';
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

/** Longest first sentence of the company's about text that the first screen shows. */
const COMPANY_LINE_CHARS = 240;

/**
 * What the company does, in its own plain words, for the first screen: the first sentence of its
 * about text. Left out when there is none, when it only repeats the headline, or when it runs so
 * long it would push the projects off the first screen (the About band below has it all).
 */
export function companyLine(company: Company, headline: string): string | undefined {
  const first = company.about[0] && firstSentence(company.about[0]);
  if (!first || first === headline || [...first].length > COMPANY_LINE_CHARS) return undefined;
  return first;
}
