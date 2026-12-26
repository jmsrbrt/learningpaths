// Static preview server for site/. No dependencies.
// Usage: node scripts/serve.mjs [--port 8080] [--base /learningpaths/] [--offline]
// --base serves the site under a subpath, the way GitHub Pages does.
// --offline turns on the service worker, on port 8081. It is off otherwise, because
// it would keep showing saved files instead of your latest edits. The separate port
// keeps the saved files away from the normal preview.
// The demo topic is not published, but the preview shows it at #/t/_demo.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = resolve(fileURLToPath(new URL('../site', import.meta.url)));
const DEMO = resolve(fileURLToPath(new URL('./fixtures/_demo', import.meta.url)));
const DEMO_PATH = 'topics/_demo/';
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const { values } = parseArgs({
  options: {
    port: { type: 'string' },
    base: { type: 'string', default: '/' },
    offline: { type: 'boolean', default: false },
  },
});
const port = Number(values.port ?? (values.offline ? 8081 : 8080));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Invalid port: ${values.port}`);
  process.exit(1);
}
const base = `/${values.base.split('/').filter(Boolean).join('/')}/`.replace('//', '/');

function send(res, status, text, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
  res.end(text);
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');

  let path;
  try {
    path = decodeURIComponent(req.url.split(/[?#]/)[0]);
  } catch {
    return send(res, 400, 'Bad request');
  }
  if (path.includes('\0')) return send(res, 400, 'Bad request');
  if (`${path}/` === base) return send(res, 302, '', { Location: base });
  if (!path.startsWith(base)) return send(res, 404, `Not found. The site is at ${base}`);

  if (path === `${base}sw.js` && !values.offline) return send(res, 404, 'Offline support is off. Use --offline');

  const local = path.slice(base.length);
  const [folder, name] = local.startsWith(DEMO_PATH) ? [DEMO, local.slice(DEMO_PATH.length)] : [ROOT, local];
  let file = resolve(folder, `./${name}`);
  if (file !== folder && !file.startsWith(folder + sep)) return send(res, 403, 'Forbidden');

  let info = await stat(file).catch(() => null);
  if (info?.isDirectory()) {
    if (!path.endsWith('/')) {
      return send(res, 302, '', { Location: encodeURI(base + path.slice(base.length) + '/') });
    }
    file = join(file, 'index.html');
    info = await stat(file).catch(() => null);
  }
  if (!info?.isFile()) return send(res, 404, 'Not found');

  res.writeHead(200, {
    'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': info.size,
    'Cache-Control': 'no-store',
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

const server = createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error(err);
    if (res.headersSent) res.destroy();
    else send(res, 500, 'Server error');
  });
});

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${port} is in use. Try --port ${port + 1}` : err);
  process.exit(1);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Local:  http://localhost:${port}${base}`);
  for (const addr of Object.values(networkInterfaces()).flat()) {
    if (addr.family === 'IPv4' && !addr.internal) {
      console.log(`Phone:  http://${addr.address}:${port}${base}`);
    }
  }
});
