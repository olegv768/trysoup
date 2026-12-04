// Plain static server, like the judging one: no rewrites, no compression,
// bound to 127.0.0.1.
//
//   node scripts/serve.mjs [dir] [port] [--data <file>]
//
// --data serves that file as /site.json, the way the jury swaps in its own data.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const args = process.argv.slice(2);
const dataAt = args.indexOf('--data');
const dataFile = dataAt >= 0 ? resolve(args.splice(dataAt, 2)[1]) : undefined;
const root = resolve(args[0] ?? 'dist');
const port = Number(args[1] ?? process.env.PORT ?? 8000);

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
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  let file = pathname === '/site.json' && dataFile ? dataFile : normalize(join(root, pathname));
  if (file !== dataFile && file !== root && !file.startsWith(root + sep)) return send(res, 403);
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    send(res, 404);
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}/${dataFile ? ` with ${dataFile} as site.json` : ''}`);
});

function send(res, status) {
  res.writeHead(status, { 'Content-Type': 'text/plain' });
  res.end(String(status));
}
