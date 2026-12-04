// Static server for the gate: same rules as scripts/serve.mjs (no rewrites,
// no compression, 127.0.0.1 only), and /site.json is swapped per test the way
// the jury swaps the file on disk, without intercepting requests in the browser.
//
//   node tests/gate-server.mjs <dir> <port>
//
// A test picks its data set with the cookie `gate-data=<file in fixtures/>`.
// __ORIGIN__ in a data set becomes http://127.0.0.1:<port>.
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? 4317);
const fixtures = new Set((await readdir('fixtures')).filter((file) => file.endsWith('.json')));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    const dataset = /(?:^|;\s*)gate-data=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
    if (pathname === '/site.json' && dataset && fixtures.has(dataset)) {
      const body = (await readFile(join('fixtures', dataset), 'utf8')).replaceAll(
        '__ORIGIN__',
        `http://127.0.0.1:${port}`,
      );
      res.writeHead(200, { 'Content-Type': TYPES['.json'] });
      return res.end(body);
    }

    let file = normalize(join(root, pathname));
    if (file !== root && !file.startsWith(root + sep)) return send(res, 403);
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    send(res, 404);
  }
}).listen(port, '127.0.0.1', () => console.log(`Gate server: ${root} at http://127.0.0.1:${port}/`));

function send(res, status) {
  res.writeHead(status, { 'Content-Type': 'text/plain' });
  res.end(String(status));
}
