import type { Project } from '../data/types';
import { GROUP_ORDER, statusGroup, statusInfo, type StatusTone } from '../data/status';
import { NO_FILTER, type ProjectFilter } from '../data/filter';

/** Search and filters. They only narrow the list; with nothing set every project is shown. */
export function Finder({
  projects,
  filter,
  onChange,
  shown,
}: {
  projects: Project[];
  filter: ProjectFilter;
  onChange: (filter: ProjectFilter) => void;
  shown: number;
}) {
  const counts = new Map<StatusTone, number>();
  for (const project of projects) {
    const tone = statusInfo(project.status).tone;
    counts.set(tone, (counts.get(tone) ?? 0) + 1);
  }
  const tones = GROUP_ORDER.filter((tone) => counts.has(tone));
  const categories = [...new Set(projects.map((p) => p.category).filter((c): c is string => Boolean(c)))].sort((a, b) =>
    a.localeCompare(b),
  );

  return (
    <div role="search" class="finder container" aria-label="Find a project">
      <div class="finder__bar">
        <div class="field">
          <label class="field__label" for="finder-query">
            Search projects
          </label>
          <div class="input-icon">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" stroke-linecap="round" />
            </svg>
            <input
              id="finder-query"
              class="input"
              type="search"
              autocomplete="off"
              placeholder="Name, purpose or audience"
              value={filter.query}
              onInput={(event) => onChange({ ...filter, query: event.currentTarget.value })}
            />
          </div>
        </div>

        {tones.length > 1 && (
          <fieldset class="field field--choice">
            <legend class="field__label">Status</legend>
            <div class="groove">
              {(['all', ...tones] as const).map((tone) => (
                <span key={tone} class="groove__option">
                  <input
                    type="radio"
                    name="finder-status"
                    id={`finder-status-${tone}`}
                    checked={filter.tone === tone}
                    onChange={() => onChange({ ...filter, tone })}
                  />
                  <label for={`finder-status-${tone}`}>
                    {tone === 'all' ? 'All' : statusGroup(tone).filter}
                    <span class="groove__count">{tone === 'all' ? projects.length : counts.get(tone)}</span>
                  </label>
                </span>
              ))}
            </div>
          </fieldset>
        )}

        {categories.length > 1 && (
          <div class="field">
            <label class="field__label" for="finder-category">
              Kind
            </label>
            {/* The browser's own list: arrows, typing a letter, the phone's picker and screen readers all
                work as people expect. Every kind is a real value; the empty one means all of them. */}
            <select
              id="finder-category"
              class="input select"
              value={filter.category ?? ''}
              onChange={(event) => onChange({ ...filter, category: event.currentTarget.value || null })}
            >
              <option value="">All kinds</option>
              {categories.map((category) => (
                <option key={category} value={category} dir="auto">
                  {category}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div class="finder__status">
        <p role="status">
          {shown === projects.length ? `Showing all ${projects.length}` : `Showing ${shown} of ${projects.length}`}
        </p>
        {filter.tag && (
          <p class="finder__tag">
            <span>
              Tagged{' '}
              <span dir="auto" class="finder__tag-name">
                {filter.tag}
              </span>
            </span>
            <button type="button" class="btn btn--card btn--small" onClick={() => onChange({ ...filter, tag: null })}>
              Show all tags
            </button>
          </p>
        )}
      </div>

      {shown === 0 && (
        <div class="finder__empty">
          <p>No project matches these filters.</p>
          <button type="button" class="btn btn--card btn--small" onClick={() => onChange(NO_FILTER)}>
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
