import { LedeText } from './Text';
import { leadText } from '../data/project-text';
import { projectHref } from '../router';
import { statusInfo } from '../data/status';
import { MoreCue, ProjectFacts, ProjectMarks, type ProjectItemProps } from './ProjectCard';
import { ProjectEmblem } from './ProjectEmblem';

/** One line of the index, for projects that are not ready yet or no longer developed. */
export function ProjectRow({ project, parentName, childNames, part }: ProjectItemProps) {
  const lead = leadText(project);
  return (
    <li id={`project-${project.id}`} class="row" data-tone={statusInfo(project.status).tone}>
      <div class="row__name">
        <div class="card__head">
          <ProjectEmblem project={project} part={part} />
          <h3 dir="auto">
            <a href={projectHref(project.id)} class="card__link">
              {project.name}
            </a>
          </h3>
        </div>
        <ProjectMarks project={project} />
      </div>
      {lead && (
        <p dir="auto" class="row__summary">
          <LedeText text={lead} />
        </p>
      )}
      <ProjectFacts project={project} parentName={parentName} childNames={childNames} />
      {/* The same cue as on the cards, last on a phone and under the name on a wide screen. */}
      <MoreCue />
    </li>
  );
}
