// Lighthouse the way the jury scores it: mobile preset, Performance and
// Accessibility, on the home page and one project page of the built dist/.
// Lighthouse is fetched on demand with npx, so `npm ci` stays small.
//
//   node scripts/lighthouse.mjs [--data fixtures/site.40.json]
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const LIGHTHOUSE = 'lighthouse@13.6.0';
const PORT = 4318;
const args = process.argv.slice(2);
const dataAt = args.indexOf('--data');
const dataFile = dataAt >= 0 ? args[dataAt + 1] : 'dist/site.json';

const site = JSON.parse(readFileSync(dataFile, 'utf8'));
const firstId = site.projects?.find((p) => typeof p?.id === 'string')?.id;
const pages = [
  ['home', `http://127.0.0.1:${PORT}/`],
  ...(firstId ? [[`project ${firstId}`, `http://127.0.0.1:${PORT}/#/projects/${encodeURIComponent(firstId)}`]] : []),
];

const server = spawn(process.execPath, ['scripts/serve.mjs', 'dist', String(PORT), '--data', dataFile], {
  stdio: 'ignore',
});
await new Promise((done) => setTimeout(done, 500));

let worst = 100;
try {
  for (const [name, url] of pages) {
    const run = spawnSync(
      'npx',
      [
        '--yes',
        LIGHTHOUSE,
        url,
        '--only-categories=performance,accessibility',
        '--output=json',
        '--output-path=stdout',
        '--quiet',
        '--chrome-flags=--headless=new',
      ],
      { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 },
    );
    if (run.status !== 0) throw new Error(`Lighthouse failed on ${url}:\n${run.stderr}`);
    const lhr = JSON.parse(run.stdout);

    const scores = Object.values(lhr.categories).map((c) => [c.title, Math.round((c.score ?? 0) * 100)]);
    worst = Math.min(worst, ...scores.map(([, score]) => score));
    console.log(`\n${name}: ${scores.map(([title, score]) => `${title} ${score}`).join(', ')}`);

    const failing = Object.values(lhr.audits)
      .filter(
        (a) => a.score !== null && a.score < 0.9 && !['informative', 'notApplicable'].includes(a.scoreDisplayMode),
      )
      .sort((a, b) => (a.score ?? 0) - (b.score ?? 0));
    for (const audit of failing)
      console.log(`  - ${audit.title}${audit.displayValue ? ` (${audit.displayValue})` : ''}`);
    for (const metric of [
      'first-contentful-paint',
      'largest-contentful-paint',
      'total-blocking-time',
      'cumulative-layout-shift',
    ]) {
      console.log(`  ${lhr.audits[metric].title}: ${lhr.audits[metric].displayValue}`);
    }
  }
} finally {
  server.kill();
}

console.log(`\nLowest score: ${worst}`);
