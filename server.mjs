// SPDX-License-Identifier: AGPL-3.0-only
// © 2026 Dennis.Z. Adapted from DailyWell 1.2.0 for ChairBreak on 2026-12-13.
import { webFiles, sourceName, sourceArchive } from './scripts/package.mjs';
import { extname } from 'node:path';
import http from 'node:http';
import { readFile } from 'node:fs/promises';

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary',
  '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
};
const files = new Map(webFiles.map(name => [name === 'index.html' ? '/' : '/' + name,
  [name, types[extname(name)]]]));
files.set('/index.html', files.get('/'));
files.set('/license.txt', ['LICENSE', 'text/plain; charset=utf-8']);
files.set('/' + sourceName, [sourceName, 'application/zip']);
const port = Number(process.env.PORT || 4174);
http.createServer(async (req, res) => {
  const file = files.get(new URL(req.url, 'http://localhost').pathname);
  if (!file || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404); res.end('Not found'); return;
  }
  try {
    const body = file[0] === sourceName ? await sourceArchive() : await readFile(new URL(file[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(500); res.end('Unable to read application file');
  }
}).listen(port, '127.0.0.1', () => console.log(`椅間休息：http://127.0.0.1:${port}`));
