import type { Project } from '../data/types';
import { statusInfo } from '../data/status';
import { planBoard } from '../data/board';
import { introLine } from '../data/project-text';
import { projectHref } from '../router';
import { StatusMark } from './StatusMark';

/** At most this many projects are named on the first screen; the rest are counted. */
const SHOWN = 6;

/**
 * The first screen's answer to "what does each project do, and can I use it today": each project's
 * status, name and the first sentence of its plain summary. Each line opens the project's page,
 * where the whole text is.
 */
export function ProjectIndex({ projects }: { projects: Project[] }) {
  // The board already holds one of each status (data/board.ts): those first, so a long list still
  // shows every kind of status here, then the rest; each group most usable first.
  const plan = planBoard(projects);
  const onBoard = new Set([...plan.parts, ...plan.ram]);
  const byRank = (list: Project[]) => [...list].sort((a, b) => statusInfo(a.status).rank - statusInfo(b.status).rank);
  const shown = [...byRank([...onBoard]), ...byRank(projects.filter((p) => !onBoard.has(p)))].slice(0, SHOWN);
  const more = projects.length - shown.length;
  if (shown.length === 0) return null;

  return (
    <div class="index">
      <ul class="index__list" aria-label="Projects at a glance">
        {shown.map((project) => {
          const what = introLine(project);
          return (
            <li key={project.id}>
              <a class="index__item" href={projectHref(project.id)}>
                {/* The spaces between the parts keep a screen reader from running the words together. */}
                <span class="index__head">
                  <StatusMark status={project.status} />{' '}
                  <span dir="auto" class="index__name">
                    {project.name}
                  </span>
                </span>{' '}
                {what && (
                  <span dir="auto" class="index__what">
                    {what}
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
      {more > 0 && <p class="index__more">{`+${more} more in the catalogue below`}</p>}
    </div>
  );
}
