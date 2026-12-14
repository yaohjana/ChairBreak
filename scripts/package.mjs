// SPDX-License-Identifier: AGPL-3.0-only
// © 2026 Dennis.Z. Adapted from DailyWell 1.2.0 for ChairBreak on 2026-12-13.
// Build from an explicit list, never a directory walk or the contents of a browser.
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';
import lesson from '../src/routine.js';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const pkg = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const version = pkg.version;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Expected a numeric release version');
export const release = 'ChairBreak-v' + version;
export const sourceName = release + '-source.zip';

export const webFiles = [
  'index.html', 'sw.js', 'manifest.webmanifest', 'src/style.css', 'src/app.js',
  'src/breeze.svg', 'src/chair.svg',
  'src/vendor/three.min.js', 'src/vendor/THREE-LICENSE.txt',
  'src/audio.js', 'src/i18n.js', 'src/moves.js', 'src/routine.js', 'src/scene3d.js',
  ...lesson.voiceClips.map(id => 'src/voice-tw/' + id + '.wav'),
  ...lesson.voiceClips.map(id => 'src/voice-cn/' + id + '.mp3'),
  ...lesson.voiceClips.map(id => 'src/voice-en/' + id + '.mp3'),
  ...lesson.voiceClips.map(id => 'src/voice-ja/' + id + '.mp3'),
];

export const sourceFiles = [
  ...webFiles, 'LICENSE', 'package.json', 'server.mjs', '.gitignore', '.gitattributes', '_headers',
  'README.md', 'MOVES.md', 'checks/session.mjs', 'checks/browser.mjs', 'scripts/package.mjs',
  'scripts/voice-tw.tsv', 'scripts/render-voice.py', 'scripts/render-multilang-voice.py',
];

const sha = data => createHash('sha256').update(data).digest('hex');
async function snapshot() {
  const files = new Map();
  for (const name of sourceFiles) {
    if (!/^[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)*$/i.test(name) || name.includes('..') ||
        files.has(name)) throw Error('Invalid release path ' + name);
    const path = resolve(root, name);
    if (await realpath(path) !== path) throw Error('Unexpected file link ' + name);
    files.set(name, await readFile(path));
  }
  const html = files.get('index.html').toString();
  if (!files.get('src/app.js').toString().includes("href = './" + sourceName + "'") ||
      !html.includes('ChairBreak ' + version)) throw Error('Source link/version mismatch');
  if (pkg.license !== 'AGPL-3.0-only' ||
      sha(files.get('LICENSE')) !== '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0') {
    throw Error('Expected the original AGPL v3 license and matching package metadata');
  }
  return files;
}

// Small ZIP32 writer. Use a fixed DOS epoch, no machine-specific metadata.
// Every local header and its central-directory record share the same fields.
function zip(files, prefix = '') {
  const parts = [], directory = [];
  let offset = 0;
  for (const [name, data] of files) {
    const path = Buffer.from(prefix + name);
    const store = name.endsWith('.zip') || name.endsWith('.png');
    const compressed = store ? data : deflateRawSync(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(store ? 0 : 8, 8);
    local.writeUInt16LE(33, 12);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(path.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50);
    entry.writeUInt16LE(20, 4);
    local.copy(entry, 6, 4);
    entry.writeUInt32LE(offset, 42);
    parts.push(local, path, compressed);
    directory.push(entry, path);
    offset += local.length + path.length + compressed.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(files.size, 8);
  end.writeUInt16LE(files.size, 10);
  const index = Buffer.concat(directory);
  end.writeUInt32LE(index.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, index, end]);
}

export async function sourceArchive(files = null) {
  return zip(files ?? await snapshot(), 'ChairBreak-' + version + '/');
}

async function build() {
  const files = await snapshot();
  const source = await sourceArchive(files);
  const pages = new Map(webFiles.map(name => [name, files.get(name)]));
  pages.set('license.txt', files.get('LICENSE'));
  pages.set('_headers', files.get('_headers'));
  pages.set(sourceName, source);
  for (const [name, data] of pages) {
    if (data.length > 25 * 1024 * 1024) throw Error('Cloudflare asset too large: ' + name);
  }
  const outputs = [[sourceName, source], [release + '-Cloudflare.zip', zip(pages)]];
  const target = resolve(root, 'dist');
  await mkdir(target, { recursive: true });
  if (await realpath(target) !== target) throw Error('Unexpected dist link');
  for (const [name, data] of outputs) {
    await writeFile(resolve(target, name), data);
    console.log(name, data.length, 'bytes');
  }
  await writeFile(resolve(target, release + '-SHA256SUMS.txt'),
    outputs.map(([name, data]) => sha(data) + '  ' + name + '\n').join(''));
  console.log('Source files:', files.size, 'Cloudflare entries:', pages.size);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
