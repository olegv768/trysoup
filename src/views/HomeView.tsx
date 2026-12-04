import { useEffect } from 'preact/hooks';
import type { Site } from '../data/types';
import { filterProjects, type ProjectFilter } from '../data/filter';
import { Layout } from '../components/Layout';
import { Paragraphs } from '../components/Text';
import { countLine } from '../data/count-line';
import { companyLine } from '../data/project-text';
import { ProjectPlatform } from '../components/ProjectPlatform';
import { ProjectIndex } from '../components/ProjectIndex';
import { Finder } from '../components/Finder';
import { ProjectGroups } from '../components/ProjectGroups';
import { headlineClass } from '../components/headline';
import { jumpTo, takePendingJump } from '../components/scroll';
import { LinkList } from '../components/LinkList';

interface HomeViewProps {
  site: Site;
  /** The project the visitor just came back from, to scroll to its card. */
  returnTo?: string;
  filter: ProjectFilter;
  onFilter: (filter: ProjectFilter) => void;
}

export function HomeView({ site, returnTo, filter, onFilter }: HomeViewProps) {
  const { company, projects } = site;
  const visible = filterProjects(projects, filter);
  const headline = company.tagline ?? company.name;
  const intro = companyLine(company, headline);

  // Arriving from a project page: go where the visitor asked (the list, the About band),
  // or else back to the card they left from.
  useEffect(() => {
    const requested = takePendingJump();
    if (requested) return jumpTo(requested);
    const item = returnTo ? document.getElementById(`project-${returnTo}`) : null;
    if (item) {
      item.scrollIntoView({ block: 'center' });
      item.querySelector('a')?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [returnTo]);

  return (
    <Layout company={company}>
      <section class="hero" aria-labelledby="hero-title">
        <div class="container hero__grid">
          <div class="hero__head">
            <h1 id="hero-title" dir="auto" class={`hero__title ${headlineClass(headline)}`}>
              {headline}
            </h1>
            {/* What the company does in plain words, before anything else is read. */}
            {intro && (
              <p dir="auto" class="hero__about">
                {intro}
              </p>
            )}
          </div>
          <div class="hero__aside">
            {/* An interface sentence, so it reads left to right; the name inside keeps its own direction. */}
            <p class="lead hero__lead" dir="ltr">
              <bdi>{company.name}</bdi> {countLine(projects)}
            </p>
            <div class="actions">
              <button type="button" class="btn btn--ink" onClick={() => jumpTo('projects')}>
                See every project
              </button>
              {company.email?.href && (
                <a class="btn btn--card" href={company.email.href}>
                  Write to us
                </a>
              )}
            </div>
          </div>
          <ProjectIndex projects={projects} />
          <ProjectPlatform projects={projects} />
        </div>
      </section>
      <div id="projects">
        <Finder projects={projects} filter={filter} onChange={onFilter} shown={visible.length} />
        <ProjectGroups projects={visible} all={projects} />
      </div>

      {company.about.length > 0 || company.links.length > 0 ? (
        <section id="about" class="band" aria-labelledby="about-title">
          <div class="container band__grid">
            <h2 id="about-title" dir="auto">
              {company.about.length > 0 ? `About ${company.name}` : `Find ${company.name}`}
            </h2>
            <Paragraphs items={company.about} class="band__text" />
            <div class="band__links">
              <LinkList links={company.links} label="Company links" />
            </div>
          </div>
        </section>
      ) : (
        <div class="page-end" />
      )}
    </Layout>
  );
}
