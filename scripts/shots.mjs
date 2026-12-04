// Full-page screenshots of the built site for design review.
//
//   node scripts/shots.mjs [--data fixtures/site.json] [--project <id>] [--dark]
//
// Writes .check/shots/<data>-<page>-<width>[-dark].png at 1440, 768 and 360 px wide.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const dataFile = option('--data') ?? 'fixtures/site.json';
const dark = args.includes('--dark');
const site = JSON.parse(readFileSync(dataFile, 'utf8'));
const projectId = option('--project') ?? site.projects?.[0]?.id;

const PORT = 4319;
const OUT = '.check/shots';
mkdirSync(OUT, { recursive: true });

const server = spawn(process.execPath, ['scripts/serve.mjs', 'dist', String(PORT), '--data', dataFile], {
  stdio: 'ignore',
});
await new Promise((done) => setTimeout(done, 400));
const browser = await chromium.launch({ channel: 'chrome' });

try {
  for (const width of [1440, 768, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 1440 ? 900 : width === 768 ? 1024 : 800 },
      colorScheme: dark ? 'dark' : 'light',
      reducedMotion: 'reduce',
    });
    const pages = [
      ['home', '/'],
      ...(projectId ? [[`project-${projectId}`, `/#/projects/${encodeURIComponent(projectId)}`]] : []),
    ];
    for (const [name, path] of pages) {
      await page.goto(`http://127.0.0.1:${PORT}${path}`);
      await page.waitForLoadState('networkidle');
      const file = `${OUT}/${basename(dataFile, '.json')}-${name}-${width}${dark ? '-dark' : ''}.png`;
      await page.screenshot({ path: file, fullPage: true });
      await page.screenshot({ path: file.replace('.png', '-fold.png') });
      console.log(file);
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
