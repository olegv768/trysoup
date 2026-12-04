import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { measure } from './layout';

/**
 * The judges' automatic gate (brief, section 4.1) plus the robustness checks
 * of section 4.2 that can be automated. Every data set in fixtures/ is served
 * as ./site.json in turn by tests/gate-server.mjs, the way the jury replaces
 * the file next to index.html.
 */

type RawProject = Record<string, unknown> & { id: string; name: string };
interface RawSite {
  company: Record<string, unknown> & { name: string };
  projects: RawProject[];
}

const DIST_DIR = process.env.DIST_DIR ?? 'dist';
const ORIGIN = `http://127.0.0.1:${process.env.GATE_PORT ?? 4317}`;
const DATASETS = readdirSync('fixtures').filter((file) => file.endsWith('.json'));
// The three judged sizes, plus a common phone and a wide desktop ("every width from 360 px up").
const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];
const EXTRA_VIEWPORTS = [
  { width: 412, height: 915 },
  { width: 1920, height: 1080 },
];
const KNOWN_STATUSES = new Set(['released', 'beta', 'in_development', 'archived']);
const PUBLIC = load('site.json');
const LEFTOVERS = ['undefined', 'null', 'NaN', '[object Object]', 'Invalid Date'];
// Elements the built index.html itself contains; more of them means data became HTML.
const BUILT_HTML = readFileSync(join(DIST_DIR, 'index.html'), 'utf8');
const BUILT_TAGS = Object.fromEntries(
  ['script', 'style', 'iframe', 'object', 'embed', 'base', 'form'].map((tag) => [
    tag,
    BUILT_HTML.split(`<${tag}`).length - 1,
  ]),
);

function load(file: string): RawSite {
  return JSON.parse(readFileSync(join('fixtures', file), 'utf8').replaceAll('__ORIGIN__', ORIGIN)) as RawSite;
}

/** Same trimming as the app: text that would actually be shown. */
function shown(value: unknown): string | undefined {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function list(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : [];
}

function paragraphs(value: unknown): string[] {
  return (
    shown(value)
      ?.split(/\r?\n\s*\n/)
      .map((part) => part.trim())
      .filter(Boolean) ?? []
  );
}

const squash = (value: string) => plain(value).replace(/\s+/g, ' ').trim().toLowerCase();

/** Every string anywhere in the data, so data that really says "null" is not taken for a leftover. */
function allStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
}

function leftoverPattern(site: RawSite): RegExp {
  const data = allStrings(site).join('\n');
  const patterns = LEFTOVERS.map(
    (word) => `${/^\w/.test(word) ? '\\b' : ''}${escape(word)}${/\w$/.test(word) ? '\\b' : ''}`,
  ).filter((pattern) => !new RegExp(pattern).test(data));
  return patterns.length ? new RegExp(patterns.join('|')) : /(?!)/;
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Every text value of a project that its page must show ("every data field
 * present in the data is shown somewhere"). Known statuses and the featured
 * flag are shown in interface words, so they are checked separately.
 */
function expectedTexts(project: RawProject, all: RawProject[]): string[] {
  const texts: (string | undefined)[] = [
    project.id,
    project.name,
    shown(project.tagline),
    shown(project.summary),
    shown(project.audience),
    shown(project.status_note),
    shown(project.category),
    shown(project.license),
    shown(project.install),
    shown(project.updated),
    ...paragraphs(project.description),
    ...(Array.isArray(project.tags) ? project.tags.map(shown) : []),
    ...list(project.links).map((link) => shown(link.label) ?? shown(link.url)),
    ...list(project.highlights).flatMap((item) => (shown(item.value) ? [shown(item.value), shown(item.label)] : [])),
    ...list(project.features).flatMap((item) => [shown(item.title), shown(item.text)]),
  ];
  const status = shown(project.status);
  if (status && !KNOWN_STATUSES.has(status)) texts.push(status);
  if (project.featured === true) texts.push('Featured');
  const parentId = shown(project.parent);
  if (parentId) {
    const parent = all.find((p) => p.id === parentId && p.id !== project.id);
    texts.push(parent ? parent.name : parentId);
  }
  return texts.filter((text): text is string => Boolean(text)).map(squash);
}

/** Company texts the home page must show. */
function companyTexts(site: RawSite): string[] {
  const company = site.company;
  const contact = company.contact as { email?: unknown } | undefined;
  return [
    company.name,
    shown(company.tagline),
    ...paragraphs(company.about),
    shown(contact?.email),
    ...list(company.links).map((link) => shown(link.label) ?? shown(link.url)),
  ]
    .filter((text): text is string => Boolean(text))
    .map(squash);
}

/** Full addresses of the images named in the data: those may fail, files of the build may not. */
function dataImageUrls(site: RawSite): Set<string> {
  const urls = new Set<string>();
  for (const project of site.projects) {
    const image = shown(project.image);
    if (!image) continue;
    try {
      const url = new URL(image, `${ORIGIN}/site.json`);
      url.hash = '';
      urls.add(url.href);
    } catch {
      // Not a URL at all: nothing can be requested for it.
    }
  }
  return urls;
}

function withoutHash(href: string): string {
  const url = new URL(href);
  url.hash = '';
  return url.href;
}

/** Opens a page with `dataset` as site.json and records everything the gate looks at. */
async function open(page: Page, dataset: string, hash = '') {
  const problems = await watch(page, dataset);
  await page.goto(`/${hash}`);
  await idle(page, problems);
  return problems;
}

const PENDING = new WeakMap<Page, Set<string>>();

/**
 * Waits for the network to go quiet. Under heavy parallel load Firefox now and
 * then never reports it, so after a while only requests still open count.
 */
async function idle(page: Page, problems: string[]) {
  const quiet = await page.waitForLoadState('networkidle', { timeout: 15_000 }).then(
    () => true,
    () => false,
  );
  if (quiet) return;
  await page.waitForLoadState('load');
  const open = [...(PENDING.get(page) ?? [])];
  if (open.length) problems.push(`requests never finished: ${open.join(', ')}`);
}

/** Serves `dataset` as site.json to this page and collects errors, failed and outside requests. */
async function watch(page: Page, dataset: string) {
  const problems: string[] = [];
  const dataImages = dataImageUrls(load(dataset));
  const isDataImage = (href: string) => /^https?:/.test(href) && dataImages.has(withoutHash(href));
  const pending = new Set<string>();
  PENDING.set(page, pending);
  page.on('request', (request) => pending.add(request.url()));
  page.on('requestfinished', (request) => pending.delete(request.url()));
  page.on('requestfailed', (request) => pending.delete(request.url()));

  page.on('pageerror', (error) => problems.push(`JS error: ${error.message}`));
  page.on('dialog', (dialog) => {
    problems.push(`dialog opened: ${dialog.type()} ${dialog.message()}`);
    void dialog.dismiss();
  });
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return;
    // The browser logs a missing data image; that is the data's fault, not the build's.
    const source = message.location().url;
    if (source && isDataImage(source)) return;
    problems.push(`console ${message.type()}: ${message.text()} (${source})`);
  });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (/^(https?|wss?):$/.test(url.protocol) && url.hostname !== '127.0.0.1')
      problems.push(`outside request: ${url.href}`);
  });
  page.on('requestfailed', (request) => {
    if (!isDataImage(request.url()))
      problems.push(`request failed: ${request.url()} (${request.failure()?.errorText})`);
  });
  page.on('response', (response) => {
    // Missing images from the data are allowed to 404; files of the build are not.
    if (response.status() >= 400 && !isDataImage(response.url()))
      problems.push(`HTTP ${response.status()}: ${response.url()}`);
  });

  await page.context().addCookies([{ name: 'gate-data', value: dataset, url: ORIGIN }]);
  return problems;
}

/** The gate and robustness checks every rendered page must pass. */
async function pageChecks(page: Page, site: RawSite, where: 'home' | 'project') {
  const result = await measure(page, BUILT_TAGS);
  const at = `${result.at} at ${page.viewportSize()?.width}px`;
  expect(result.overflow, `horizontal scroll, ${at}`).toBe('');
  expect(result.text, `null/undefined on the page, ${at}`).not.toMatch(leftoverPattern(site));
  expect(result.unsafeLinks, `unsafe links, ${at}`).toEqual([]);
  expect(result.injected, `HTML from data rendered as HTML, ${at}`).toEqual([]);
  expect(result.emptyBoxes, `empty boxes, ${at}`).toEqual([]);
  expect(result.brokenImages, `broken image icons, ${at}`).toEqual([]);
  expect(result.overlaps, `text drawn over other text, ${at}`).toEqual([]);
  // The project page is where text is read in full; on the home page a cut text needs a way to read it.
  const unreadable = result.cut.filter((item) => where === 'project' || !item.readable);
  expect(unreadable, `text cut off without a way to read it, ${at}`).toEqual([]);
  // Shortening is for texts far longer than usual: the company's own content is never cut, at any width.
  if (site === PUBLIC) expect(result.cut, `real content cut short, ${at}`).toEqual([]);
  return plain(result.text);
}

/** Firefox leaves bidi control characters out of innerText; compare text without them everywhere. */
function plain(text: string): string {
  return text.replace(/[‎‏‪-‮⁦-⁩]/g, '');
}

const strongDirection = (text: string) => /[A-Za-zÀ-ɏЀ-ӿ]|[֐-ࣿיִ-﷿ﹰ-﻿]/.exec(text)?.[0];
const startsRtl = (text: string) => /[֐-ࣿיִ-﷿ﹰ-﻿]/.test(strongDirection(text) ?? '');

for (const dataset of DATASETS) {
  const site = dataset === 'site.json' ? PUBLIC : load(dataset);

  test.describe(dataset, () => {
    for (const viewport of VIEWPORTS) {
      test(`home ${viewport.width}x${viewport.height}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        const problems = await open(page, dataset);
        const text = await pageChecks(page, site, 'home');

        expect(text).toContain(plain(site.company.name.trim()));
        for (const project of site.projects)
          expect(text, `project ${project.id}`).toContain(plain(project.name.trim()));
        const flat = squash(text);
        for (const expected of companyTexts(site))
          expect(flat, 'company text missing from the home page').toContain(expected);

        if (dataset !== 'site.json') {
          expect(text).not.toMatch(new RegExp(`\\b${PUBLIC.company.name}\\b`));
          expect(text).not.toContain(String(PUBLIC.company.tagline));
          for (const project of PUBLIC.projects) {
            expect(text).not.toContain(project.name);
            for (const field of [project.tagline, project.summary])
              if (shown(field)) expect(text).not.toContain(shown(field));
          }
          expect(await page.title()).not.toMatch(new RegExp(`\\b${PUBLIC.company.name}\\b`));
        }
        expect(problems).toEqual([]);
      });

      test(`project pages ${viewport.width}x${viewport.height}`, async ({ page }) => {
        // Every project of the set, one after another, each after its entrance animations finish.
        test.setTimeout(240_000);
        await page.setViewportSize(viewport);
        const problems = await open(page, dataset);
        for (const project of site.projects) {
          await page.evaluate((hash) => (location.hash = hash), `#/projects/${encodeURIComponent(project.id)}`);
          await expect(page.locator('h1')).toHaveText(project.name.trim());
          const text = squash(await pageChecks(page, site, 'project'));
          for (const expected of expectedTexts(project, site.projects)) {
            expect(text, `${project.id}: field value missing from its page`).toContain(expected);
          }
        }
        expect(problems).toEqual([]);
      });
    }

    for (const viewport of EXTRA_VIEWPORTS) {
      test(`no sideways scroll ${viewport.width}x${viewport.height}`, async ({ page }) => {
        test.setTimeout(240_000);
        await page.setViewportSize(viewport);
        const problems = await open(page, dataset);
        await pageChecks(page, site, 'home');
        for (const project of site.projects) {
          await page.evaluate((hash) => (location.hash = hash), `#/projects/${encodeURIComponent(project.id)}`);
          await expect(page.locator('h1')).toHaveText(project.name.trim());
          await pageChecks(page, site, 'project');
        }
        expect(problems).toEqual([]);
      });
    }

    // Gate check 3 as the jury runs it: each project address opened directly in a fresh page load.
    test('project addresses opened directly', async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize(VIEWPORTS[0]!);
      const problems = await watch(page, dataset);
      for (const project of site.projects) {
        await page.goto('about:blank');
        await page.goto(`/#/projects/${encodeURIComponent(project.id)}`);
        await idle(page, problems);
        await expect(page.locator('h1'), project.id).toHaveText(project.name.trim());
        const summary = shown(project.summary);
        if (summary) {
          const shownSummary = page.getByText(summary.replace(/\s+/g, ' '), { exact: false }).filter({ visible: true });
          await expect(shownSummary.first(), `${project.id}: summary not visible`).toBeVisible();
        }
      }
      expect(problems).toEqual([]);
    });

    test('unknown project id', async ({ page }) => {
      const problems = await open(page, dataset, '#/projects/no-such-id');
      await expect(page.locator('h1')).toContainText('not on the list');
      expect(problems).toEqual([]);
    });

    // Brief: "Text may be in any language and script, including right-to-left."
    const rtlProjects = site.projects.filter((project) => startsRtl(project.name));
    if (rtlProjects.length || startsRtl(site.company.name)) {
      test('right-to-left text runs right to left', async ({ page }) => {
        await page.setViewportSize(VIEWPORTS[0]!);
        const problems = await open(page, dataset);
        const wrong: string[] = [];
        // Direction of the innermost element holding exactly this text.
        const direction = (text: string, scope = 'body') =>
          page.evaluate(
            ({ text, scope }) => {
              const same = (node: Element) => node.textContent?.trim() === text.trim();
              const el = [...document.querySelectorAll(`${scope}, ${scope} *`)].find(
                (node) => same(node) && ![...node.children].some(same),
              );
              return el ? (el.matches(':dir(rtl)') ? 'rtl' : 'ltr') : 'missing';
            },
            { text, scope },
          );
        if (startsRtl(site.company.name)) {
          const found = await direction(site.company.name);
          if (found !== 'rtl') wrong.push(`home: company name is ${found}`);
        }
        for (const project of rtlProjects) {
          await page.evaluate((hash) => (location.hash = hash), `#/projects/${encodeURIComponent(project.id)}`);
          await expect(page.locator('h1')).toHaveText(project.name.trim());
          const name = await direction(project.name, 'h1');
          if (name !== 'rtl') wrong.push(`${project.id}: name is ${name}`);
          const summary = shown(project.summary);
          const summaryDirection = summary && startsRtl(summary) ? await direction(summary) : 'rtl';
          if (summaryDirection !== 'rtl') wrong.push(`${project.id}: summary is ${summaryDirection}`);
        }
        expect(wrong, 'right-to-left text laid out left to right').toEqual([]);
        expect(problems).toEqual([]);
      });
    }

    test('first load of the home page', async ({ page }) => {
      const images = dataImageUrls(site);
      const bodies: Promise<number>[] = [];
      page.on('response', (response) => {
        if (images.has(withoutHash(response.url()))) return;
        bodies.push(
          response.body().then(
            (body) => body.length,
            () => 0,
          ),
        );
      });
      await open(page, dataset);
      const firstLoad = (await Promise.all(bodies)).reduce((sum, size) => sum + size, 0);
      expect(firstLoad, 'first load without data images').toBeLessThanOrEqual(1500 * 1024);
    });
  });
}

test('size of the build', () => {
  expect(statSync(join(DIST_DIR, 'index.html')).isFile(), 'index.html at the root').toBe(true);
  expect(sizeOf(DIST_DIR), 'dist size').toBeLessThanOrEqual(15 * 1024 * 1024);
});

function sizeOf(path: string): number {
  const stats = statSync(path);
  if (!stats.isDirectory()) return stats.size;
  return readdirSync(path).reduce((sum, name) => sum + sizeOf(join(path, name)), 0);
}
