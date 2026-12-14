// SPDX-License-Identifier: AGPL-3.0-only
// © 2026 Dennis.Z. Adapted from DailyWell 1.2.0 for ChairBreak on 2026-12-13.
importScripts('./src/moves.js', './src/routine.js');
const prefix = 'chairbreak-' + self.registration.scope + '-';
const nameOfCache = prefix + '1.1.0';
const licenseAsset = /\.github\.io$/i.test(self.location.hostname) ? './LICENSE' : './license.txt';
const assets = [
  './', './index.html', licenseAsset, './manifest.webmanifest',
  './src/style.css', './src/breeze.svg', './src/chair.svg',
  './src/vendor/three.min.js', './src/vendor/THREE-LICENSE.txt',
  './src/i18n.js', './src/moves.js', './src/routine.js', './src/scene3d.js',
  './src/audio.js', './src/app.js',
  ...ChairRoutine.voiceClips.map(id => './src/voice-tw/' + id + '.wav'),
  ...ChairRoutine.voiceClips.map(id => './src/voice-cn/' + id + '.mp3'),
  ...ChairRoutine.voiceClips.map(id => './src/voice-en/' + id + '.mp3'),
  ...ChairRoutine.voiceClips.map(id => './src/voice-ja/' + id + '.mp3'),
];
const allowed = new Set(assets.map(path => new URL(path, self.location.href).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(nameOfCache).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== nameOfCache)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !allowed.has(request.url) || request.headers.has('Range')) return;
  event.respondWith(fetch(request).catch(async error => {
    const cached = await caches.match(request, {cacheName:nameOfCache});
    if (!cached) throw error;
    return cached;
  }));
});
