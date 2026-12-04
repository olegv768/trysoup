import { defineConfig, devices } from '@playwright/test';

// Repeats the judges' automatic gate against a built folder.
//   DIST_DIR         folder to serve (default dist)
//   GATE_PORT        port of the local server (default 4317)
//   GATE_BROWSERS    chrome (default, the jury's browser), all, or a list: chrome,webkit
//   PW_FIREFOX_PATH  another copy of Playwright's firefox.exe, for a machine where
//                    the one in ms-playwright does not start
// The brief also asks for current Firefox and Safari: `npm run check:browsers`
// runs all three. Chrome is the installed one (channel: 'chrome'); Firefox and
// WebKit come from `npx playwright install firefox webkit`.
const PORT = Number(process.env.GATE_PORT ?? 4317);
const DIST_DIR = process.env.DIST_DIR ?? 'dist';
const BROWSERS = (process.env.GATE_BROWSERS ?? 'chrome').split(',').map((name) => name.trim());
const FIREFOX_PATH = process.env.PW_FIREFOX_PATH || undefined;

const projects = [
  { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
  { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: { executablePath: FIREFOX_PATH } } },
  { name: 'webkit', use: { ...devices['Desktop Safari'] } },
];

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
  },
  projects: projects.filter((project) => BROWSERS.includes('all') || BROWSERS.includes(project.name)),
  webServer: {
    command: `node tests/gate-server.mjs ${DIST_DIR} ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
  },
});
