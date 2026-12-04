// Builds into .stress-dist (dist/ stays untouched) and runs the gate in
// Chrome, Firefox and WebKit on every data set in fixtures/.
//
//   npm run check:browsers                      all three browsers
//   npm run check:browsers -- --project=webkit  extra arguments go to Playwright
//   GATE_BROWSERS=chrome,webkit npm run check:browsers  a subset
//
// Firefox and WebKit are installed once with `npx playwright install firefox webkit`.
import { spawnSync } from 'node:child_process';

const OUT_DIR = '.stress-dist';

function run(script, args, env = {}) {
  const result = spawnSync(process.execPath, [script, ...args], {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('node_modules/vite/bin/vite.js', ['build', '--outDir', OUT_DIR, '--emptyOutDir']);
run('node_modules/@playwright/test/cli.js', ['test', ...process.argv.slice(2)], {
  DIST_DIR: OUT_DIR,
  GATE_BROWSERS: process.env.GATE_BROWSERS ?? 'all',
  // Another port than `npm run check` (4317), so both can run at the same time.
  GATE_PORT: process.env.GATE_PORT ?? '4391',
});
