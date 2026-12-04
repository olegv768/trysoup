import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { unzipSync } from 'fflate';
import { expect, test } from '@playwright/test';

/**
 * Gate check 1 the way the jury runs it: pack the build with the release
 * script, unpack dist.zip into an empty folder, serve that folder with a plain
 * static server (no rewrites) and open the site from it.
 */

const DIST_DIR = process.env.DIST_DIR ?? 'dist';
const PUBLIC_DATA = readFileSync('public/site.json');

test('dist.zip unpacks into a site that works', async ({ page }, testInfo) => {
  const work = testInfo.outputPath('release');
  cpSync(DIST_DIR, join(work, 'dist'), { recursive: true });
  const packed = spawnSync(process.execPath, [resolve('scripts/zip.mjs')], { cwd: work, encoding: 'utf8' });
  expect(packed.status, packed.stderr).toBe(0);

  const files = unzipSync(readFileSync(join(work, 'dist.zip')));
  const names = Object.keys(files).filter((name) => !name.endsWith('/'));
  expect(names, 'index.html at the root of the archive, no parent folder').toContain('index.html');
  expect(
    names.filter((name) => name.includes('\\')),
    'backslashes in archive paths',
  ).toEqual([]);
  expect(
    Buffer.compare(Buffer.from(files['site.json']!), PUBLIC_DATA),
    'site.json in the archive is the public one',
  ).toBe(0);

  const root = join(work, 'unpacked');
  for (const name of names) {
    const target = join(root, name);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, files[name]!);
  }

  const server = await serve(root);
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    for (const name of names) {
      const response = await page.request.get(`${origin}/${name.split('/').map(encodeURIComponent).join('/')}`);
      expect(response.status(), name).toBe(200);
      expect(Buffer.compare(await response.body(), Buffer.from(files[name]!)), `${name} is served as packed`).toBe(0);
    }
    expect((await page.request.get(`${origin}/projects/x`)).status(), 'the server has no rewrites').toBe(404);
    // Headless test browsers never ask for it, but a visible Chrome does, whatever the page declares.
    expect((await page.request.get(`${origin}/favicon.ico`)).status(), '/favicon.ico is in the build').toBe(200);

    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(`JS error: ${error.message}`));
    page.on('requestfailed', (request) => problems.push(`request failed: ${request.url()}`));
    page.on(
      'response',
      (response) => response.status() >= 400 && problems.push(`HTTP ${response.status()}: ${response.url()}`),
    );
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (/^https?:$/.test(url.protocol) && url.origin !== origin)
        problems.push(`request outside the site: ${url.href}`);
    });

    const site = JSON.parse(PUBLIC_DATA.toString('utf8')) as {
      company: { name: string };
      projects: { id: string; name: string }[];
    };
    await page.goto(`${origin}/`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText(site.company.name);
    const first = site.projects[0]!;
    await page.goto(`${origin}/#/projects/${encodeURIComponent(first.id)}`);
    await expect(page.locator('h1')).toHaveText(first.name);
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

/** A plain static file server on a free port, like `python -m http.server`: no rewrites, no compression. */
function serve(root: string): Promise<Server> {
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
  };
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname);
    let file = normalize(join(root, path));
    if (file !== root && !file.startsWith(root + sep)) return void response.writeHead(403).end();
    if (path.endsWith('/')) file = join(file, 'index.html');
    try {
      const body = readFileSync(file);
      response
        .writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream' })
        .end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((ready) => server.listen(0, '127.0.0.1', () => ready(server)));
}
