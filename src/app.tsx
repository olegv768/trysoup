import { useEffect, useRef, useState } from 'preact/hooks';
import { loadSite } from './data/load';
import type { Site } from './data/types';
import { useRoute } from './router';
import { HomeView } from './views/HomeView';
import { NO_FILTER, type ProjectFilter } from './data/filter';
import { ProjectView } from './views/ProjectView';
import { NotFoundView } from './views/NotFoundView';
import { MessageView } from './views/MessageView';
import { jumpAfterNavigation } from './components/scroll';

type LoadState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; site: Site };

export function App() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const route = useRoute();
  const lastProjectId = useRef<string | undefined>(undefined);
  // Kept here, above the routes, so search and filters survive a visit to a project page.
  const [filter, setFilter] = useState<ProjectFilter>(NO_FILTER);

  // A tag on a project page opens the home page filtered to that tag, at the list.
  const showTag = (tag: string) => {
    setFilter({ ...NO_FILTER, tag });
    jumpAfterNavigation('projects');
    location.hash = '#/';
  };

  useEffect(() => {
    loadSite().then(
      (site) => setState({ kind: 'ready', site }),
      // The message view says the content could not load and offers to try again.
      () => setState({ kind: 'error' }),
    );
  }, []);

  const site = state.kind === 'ready' ? state.site : undefined;
  const project = site && route.name === 'project' ? site.projects.find((p) => p.id === route.id) : undefined;

  // Remembered so the home page can scroll back to the card the visitor came from.
  useEffect(() => {
    if (route.name === 'project') lastProjectId.current = route.id;
  }, [route]);

  useEffect(() => {
    if (!site) return;
    document.title = project ? `${project.name} · ${site.company.name}` : site.company.name;
  }, [site, project]);

  if (state.kind === 'loading') return <MessageView busy />;
  if (state.kind === 'error') return <MessageView title="The page could not load its content." />;

  if (route.name === 'project') {
    return project ? (
      <ProjectView key={project.id} site={state.site} project={project} onTag={showTag} />
    ) : (
      <NotFoundView company={state.site.company} />
    );
  }

  return <HomeView site={state.site} returnTo={lastProjectId.current} filter={filter} onFilter={setFilter} />;
}
