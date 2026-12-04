import { LedeText } from './Text';
import type { Project } from '../data/types';
import type { PartKind } from '../data/board';
import { leadText } from '../data/project-text';
import { projectHref } from '../router';
import { FeaturedMark, StatusMark } from './StatusMark';
import { statusInfo } from '../data/status';
import { ProjectEmblem } from './ProjectEmblem';

export interface ProjectItemProps {
  project: Project;
  /** Name of the parent project when it exists in the data. */
  parentName?: string;
  /** Names of projects that belong to this one. */
  childNames: string[];
  /** The part it is drawn as on the hero's motherboard, repeated beside its name. */
  part: PartKind;
}

/**
 * One compact index card for every project on the home page: name, status, what it is,
 * who it is for. Numbers, taglines and the rest wait on the project page.
 * The whole card is the link (through the name's ::after), so it stays one tab stop.
 * Its top edge carries the status colour (data-tone, catalogue.css).
 */
export function ProjectCard({ project, parentName, childNames, part }: ProjectItemProps) {
  const lead = leadText(project);
  return (
    <article id={`project-${project.id}`} class="card stock" data-tone={statusInfo(project.status).tone}>
      <div class="card__main">
        <div class="card__head">
          <ProjectEmblem project={project} part={part} />
          <h3 dir="auto">
            <a href={projectHref(project.id)} class="card__link">
              {project.name}
            </a>
          </h3>
        </div>
        <ProjectMarks project={project} />
        {lead && (
          <p dir="auto" class="card__summary">
            <LedeText text={lead} />
          </p>
        )}
      </div>
      <ProjectFacts project={project} parentName={parentName} childNames={childNames} />
      <MoreCue />
    </article>
  );
}

/** The visible cue that the whole card or row opens the project page (the link is the name). */
export function MoreCue() {
  return (
    <span aria-hidden="true" class="card__more">
      Full details
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M3 8h9M8.5 4l4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </span>
  );
}

/** Status, "featured" and the status note, in that order. */
export function ProjectMarks({ project, lead = false }: { project: Project; lead?: boolean }) {
  return (
    <div class={lead ? 'marks marks--lead' : 'marks'}>
      <StatusMark status={project.status} lead={lead} />
      {project.featured && <FeaturedMark />}
      {project.statusNote && (
        <span dir="auto" class="status-note">
          {project.statusNote}
        </span>
      )}
    </div>
  );
}

/**
 * Who a project is for, as a sentence that opens with an accented "For". When the data already
 * opens that way ("For teams that…"), its own word takes the accent instead of being repeated.
 */
export function ForLine({ audience, lead = false }: { audience: string; lead?: boolean }) {
  const own = /^for\s/i.test(audience);
  return (
    <p dir="auto" class={lead ? 'for-line for-line--lead' : 'for-line'}>
      <span class="for-line__label">{own ? audience.slice(0, 3) : 'For'}</span>
      {own ? audience.slice(3) : ` ${audience}`}
    </p>
  );
}

/**
 * Who it is for, as a sentence; what kind of thing it is and how it relates to the others, as
 * small labels under it.
 */
export function ProjectFacts({
  project,
  parentName,
  childNames,
}: Pick<ProjectItemProps, 'project' | 'parentName' | 'childNames'>) {
  const labels = [
    project.category,
    parentName && `Part of ${parentName}`,
    childNames.length > 0 && `Includes ${childNames.join(', ')}`,
  ].filter((label): label is string => Boolean(label));
  if (!project.audience && labels.length === 0) return null;
  return (
    <div class="card__meta">
      {project.audience && <ForLine audience={project.audience} />}
      {labels.length > 0 && (
        <ul class="card__labels">
          {labels.map((label) => (
            <li key={label} dir="auto">
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
