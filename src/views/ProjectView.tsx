import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { Project, Site } from '../data/types';
import { statusGroup, statusInfo } from '../data/status';
import { homeHref, projectHref } from '../router';
import { Layout } from '../components/Layout';
import { LedeText, Paragraphs } from '../components/Text';
import { ForLine, ProjectMarks } from '../components/ProjectCard';
import { LinkList } from '../components/LinkList';
import { InstallCommand } from '../components/InstallCommand';
import { ProjectImage } from '../components/ProjectImage';
import { headlineClass } from '../components/headline';

interface ProjectViewProps {
  site: Site;
  project: Project;
  /** Show the home page filtered to one tag. */
  onTag: (tag: string) => void;
}

export function ProjectView({ site, project, onTag }: ProjectViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  // normalize.ts drops a parent equal to the project's own id, so neither list holds the project itself.
  const parent = site.projects.find((p) => p.id === project.parent);
  const parts = site.projects.filter((p) => p.parent === project.id);
  const primaryLink = project.links.find((link) => link.href);
  const hasDetail = project.description.length > 0;
  const hasRelated = Boolean(project.parent) || parts.length > 0;
  const hasSide = project.links.length > 0 || hasRelated;
  const meaning = statusGroup(statusInfo(project.status).tone).meaning;
  const heads = sectionHeads(project.name);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <Layout company={site.company}>
      <div class="project-hero desk">
        <div class="container">
          <a href={homeHref} class="back">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              aria-hidden="true"
            >
              <path d="M10 3 5 8l5 5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            All projects
          </a>
          <div class="project-hero__grid">
            <div class="project-hero__text">
              <h1 ref={heading} tabIndex={-1} dir="auto" class={headlineClass(project.name)}>
                {project.name}
              </h1>
              <ProjectMarks project={project} lead />
              {/* Someone who opens this address directly learns here whether they can use it today. */}
              {meaning && <p class="status-meaning">{meaning}</p>}
              {/* The plain summary is what a newcomer reads first; the tagline follows, quieter. */}
              {project.summary && (
                <p dir="auto" class="lead project-hero__summary">
                  <LedeText text={project.summary} />
                </p>
              )}
              {project.tagline && (
                <p dir="auto" class={project.summary ? 'project-hero__tagline' : 'lead'}>
                  {project.tagline}
                </p>
              )}
              {project.install && <InstallCommand command={project.install} />}
              {primaryLink?.href && (
                <div class="actions">
                  {/* The one dark button on the page: Copy beside the command stays a light one. */}
                  <a
                    class="btn btn--ink btn--data"
                    href={primaryLink.href}
                    target={primaryLink.href.startsWith('mailto:') ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    dir="auto"
                  >
                    {primaryLink.label}
                  </a>
                </div>
              )}
            </div>
            <KeyFacts project={project} onTag={onTag} />
          </div>
        </div>
      </div>

      {/* A project with nothing more to say ends with its header, without an empty band below. */}
      {(project.features.length > 0 || hasDetail || hasSide) && (
        <div class="container page-end">
          {project.features.length > 0 && (
            <Section title={heads.does}>
              <ul class="feature-list">
                {project.features.map((feature, index) => (
                  <li key={index}>
                    {feature.title && <h3 dir="auto">{feature.title}</h3>}
                    {feature.text && <p dir="auto">{feature.text}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* The long text beside where to find it, so neither leaves half the page empty. */}
          {(hasDetail || hasSide) && (
            <div class={`project-split ${hasDetail && hasSide ? '' : 'project-split--single'}`}>
              {hasDetail && (
                <Section title={heads.more}>
                  <Paragraphs items={project.description} class="prose" />
                </Section>
              )}
              {hasSide && (
                <div class="project-split__side">
                  {project.links.length > 0 && (
                    <Section title={heads.where}>
                      <LinkList links={project.links} label="Project links" />
                    </Section>
                  )}
                  {hasRelated && <Related title={heads.related} project={project} parent={parent} parts={parts} />}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}

/** The project this one belongs to, and the ones that belong to it. */
function Related({
  title,
  project,
  parent,
  parts,
}: {
  title: string;
  project: Project;
  parent?: Project;
  parts: Project[];
}) {
  return (
    <Section title={title}>
      <ul class="link-rows">
        {project.parent && (
          <li>
            {parent ? (
              <a href={projectHref(parent.id)} dir="auto">
                {parent.name}
              </a>
            ) : (
              <span dir="auto">{project.parent}</span>
            )}
            <span class="link-rows__kind">{parent ? 'This project is part of it' : 'Part of, not listed here'}</span>
          </li>
        )}
        {parts.map((child) => (
          <li key={child.id}>
            <a href={projectHref(child.id)} dir="auto">
              {child.name}
            </a>
            <span class="link-rows__kind">Part of this project</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** The card beside the headline: the project's image, its key numbers, who it is for and its facts. */
function KeyFacts({ project, onTag }: { project: Project; onTag: (tag: string) => void }) {
  const status = statusInfo(project.status);
  // Each fact under its own small label, the value exactly as the data gives it.
  const facts: { term: string; value: ComponentChildren; tone?: string; code?: boolean }[] = [
    {
      term: 'Status',
      tone: status.tone,
      // In plain words, with the value exactly as the data gives it beside them.
      value:
        status.label === project.status ? (
          project.status
        ) : (
          <>
            {status.label} <span class="fact-raw">{project.status}</span>
          </>
        ),
    },
  ];
  if (project.category) facts.push({ term: 'Kind', value: project.category });
  if (project.license) facts.push({ term: 'License', value: project.license });
  // A machine-readable date only when the data gives one in the expected form; else the text as given.
  if (project.updated) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(project.updated);
    facts.push({
      term: 'Updated',
      value: date ? <time dateTime={project.updated}>{project.updated}</time> : project.updated,
    });
  }
  // The brief asks for every field somewhere; the id is also the end of this page's address.
  facts.push({ term: 'ID', value: project.id, code: true });

  return (
    <aside class="key-facts stock" aria-labelledby="key-facts-title">
      <p id="key-facts-title" class="panel-bar">
        Key facts
      </p>
      {project.image && <ProjectImage image={project.image} class="key-facts__image" />}
      {project.highlights.length > 0 && (
        <dl class="figures">
          {project.highlights.map((item, index) => (
            <div key={index}>
              {item.label && <dt dir="auto">{item.label}</dt>}
              <dd dir="auto">{item.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {project.audience && <ForLine audience={project.audience} lead />}
      <dl class="specs">
        {facts.map(({ term, value, tone, code }) => (
          <div key={term} class="spec" data-tone={tone}>
            <dt>{term}</dt>
            <dd dir="auto" class={code ? 'spec__code' : undefined}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {project.tags.length > 0 && (
        <ul class="tags" aria-label="Tags: show every project with the same tag">
          {project.tags.map((tag) => (
            <li key={tag}>
              <button type="button" dir="auto" onClick={() => onTag(tag)}>
                {tag}
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** Section heads name a short project ("What Notebook does"); a long name would turn them into paragraphs. */
function sectionHeads(name: string) {
  const short = [...name].length <= 24;
  return {
    does: short ? `What ${name} does` : 'What it does',
    more: short ? `More about ${name}` : 'More about it',
    where: short ? `Where to find ${name}` : 'Where to find it',
    related: short ? `Related to ${name}` : 'Related projects',
  };
}

/** Every section head on the page has one size, the size of the section heads on the home page. */
function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="section">
      <h2 dir="auto" class="section__head">
        {title}
      </h2>
      {children}
    </section>
  );
}
