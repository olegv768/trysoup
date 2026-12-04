import type { Project } from '../data/types';
import { GROUP_ORDER, statusGroup, statusInfo } from '../data/status';
import { ProjectCard } from './ProjectCard';
import { ProjectRow } from './ProjectRow';
import { partKind, planBoard } from '../data/board';

/** As many columns as fill the row without an empty cell: 1, 2, 2 by 2 for four, else 3. */
function columnsFor(count: number): number {
  return count === 1 ? 1 : count === 2 || count === 4 ? 2 : 3;
}

/**
 * The catalogue: one section per status, most usable first. Projects that work today or in
 * beta are cards; those still being built or archived are a plain index of rows. Within a
 * section, featured projects come first (see sortProjects).
 */
export function ProjectGroups({ projects, all }: { projects: Project[]; all: Project[] }) {
  const names = new Map(all.map((p) => [p.id, p.name]));
  // The board is planned from every project, so a card shows the same part whatever the filter.
  const plan = planBoard(all);
  const related = (project: Project) => ({
    part: partKind(project, plan),
    parentName: project.parent ? names.get(project.parent) : undefined,
    childNames: all.filter((p) => p.parent === project.id).map((p) => p.name),
  });

  return (
    <>
      {GROUP_ORDER.map((tone) => {
        const members = projects.filter((p) => statusInfo(p.status).tone === tone);
        if (members.length === 0) return null;
        const group = statusGroup(tone);
        const headingId = `group-${tone}`;
        return (
          <section key={tone} class="group" aria-labelledby={headingId} data-tone={tone}>
            <div class="container">
              <div class="group__head">
                <div class="group__title">
                  <h2 id={headingId}>{group.title}</h2>
                  {group.intro && <p class="group__intro">{group.intro}</p>}
                </div>
                {/* How many, counted from the data: a figure, set large, that the eye can compare. */}
                <p class="group__count" data-tone={tone}>
                  <span class="group__count-n">{members.length}</span>
                  <span class="group__count-word">{members.length === 1 ? 'project' : 'projects'}</span>
                </p>
              </div>
              {group.layout === 'rows' ? (
                <ul class={`rows ${tone === 'archived' ? 'rows--quiet' : ''}`}>
                  {members.map((project) => (
                    <ProjectRow key={project.id} project={project} {...related(project)} />
                  ))}
                </ul>
              ) : (
                <ul class="cards" data-cols={columnsFor(members.length)}>
                  {members.map((project) => (
                    <li key={project.id}>
                      <ProjectCard project={project} {...related(project)} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
