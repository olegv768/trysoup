import type { Project } from './types';
import { GROUP_ORDER, statusGroup, statusInfo } from './status';

/**
 * The sentence under the headline after the company's name, counted from the data and worded like
 * the sections below: "[Acme] has 4 projects: 1 ready to use today, 2 to try in beta and 1 still
 * being built." The view sets the name apart, so a name in any script keeps the sentence in order.
 */
export function countLine(projects: Project[]): string {
  const total = projects.length;
  if (total === 0) return 'has no projects listed yet.';
  const counts = GROUP_ORDER.map((tone) => ({
    phrase: statusGroup(tone).count,
    n: projects.filter((p) => statusInfo(p.status).tone === tone).length,
  })).filter(({ n }) => n > 0);

  const head = `has ${total} ${total === 1 ? 'project' : 'projects'}`;
  if (counts.length === 1) return `${head}, ${total === 1 ? '' : 'all '}${counts[0]!.phrase}.`;
  const parts = counts.map(({ n, phrase }) => `${n} ${phrase}`);
  return `${head}: ${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}.`;
}
