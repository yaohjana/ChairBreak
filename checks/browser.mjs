// SPDX-License-Identifier: AGPL-3.0-only
// Optional test. No input records or shared browser profile are used.
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { sourceArchive, sourceName } from '../scripts/package.mjs';

if (!process.argv[2]) throw Error('Provide the absolute path to playwright-core/index.mjs');
const { chromium } = await import(pathToFileURL(process.argv[2]));
const root = new URL('../', import.meta.url);
const output = process.argv[3] || fileURLToPath(new URL('artifacts/', root));
await mkdir(output, {recursive:true});
const port = process.env.VERIFY_PORT || '4294';
const origin = 'http://127.0.0.1:' + port;
const errors = [];
const server = spawn(process.execPath, ['server.mjs'], {
  cwd:fileURLToPath(root), env:{...process.env, PORT:port}, windowsHide:true
});
let browser;
function check(label) { console.log('PASS',label); }
try {
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Cannot start test server')})]);
  browser = await chromium.launch({headless:true});
  async function open(url, fake = false) {
    const page = await browser.newPage({locale:'zh-TW',viewport:{width:375,height:667}});
    page.setDefaultTimeout(7000);
    page.on('pageerror',e=>errors.push(e.message));
    page.context().on('request',req=>{
      const u=new URL(req.url());
      if (!(req.url().startsWith(root.href) || u.origin===origin) || req.method()!=='GET') errors.push(req.url());
    });
    await page.addInitScript(simulate => {
      if (simulate) {
        window.fake = 0;
        performance.now = () => window.fake;
      }
      window.meters = [];
      window.clips = [];
      window.Audio = class extends Audio {
        constructor(url) { super(url); window.clips.push(this); }
      };
      const original = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function(target,...args) {
        if (target === this.context.destination) {
          const meter = this.context.createAnalyser();
          meter.fftSize = 4096;
          original.call(this,meter);
          window.meters.push(meter);
        }
        return original.call(this,target,...args);
      };
    }, fake);
    await page.goto(url);
    await page.waitForSelector('#list li',{state:'attached'});
    return page;
  }
  const local = await open(new URL('index.html',root).href);
  for (const [width,height] of [[1360,880],[850,730],[375,812],[375,667],[320,568]]) {
    await local.setViewportSize({width,height});
    await local.waitForFunction(w=>document.querySelector('#plan').open===(w>=800),width);
    assert.ok(await local.evaluate(()=>{
      const bounded = selector=>{
        const r=document.querySelector(selector).getBoundingClientRect();
        return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
      };
      const scene=document.querySelector('.scene').getBoundingClientRect();
      return document.documentElement.scrollWidth<=innerWidth && bounded('#start') &&
        bounded('#state') && bounded('#stop') && bounded('#manual') &&
        scene.right<=document.querySelector('.player').getBoundingClientRect().right;
    }),'layout '+width);
    await local.screenshot({path:resolve(output,width+'-'+height+'.png')});
  }
  check('file launch and timer controls at desktop, tablet, 375x812, 375x667 and 320x568');
  await local.setViewportSize({width:375,height:667});
  await local.locator('#start').press('Enter');
  await local.waitForFunction(()=>window.clips.some(c=>!c.paused && c.currentTime>.08));
  assert.ok(await local.evaluate(()=>window.clips.at(-1).src.endsWith('/settle.wav')));
  await local.click('#mute');
  assert.ok(await local.evaluate(()=>window.clips.every(c=>c.paused)));
  assert.equal(await local.getAttribute('#music','aria-pressed'),'true');
  assert.ok(await local.isDisabled('#voice'));
  await local.click('#mute');
  await local.waitForFunction(()=>!window.clips.at(-1).paused && window.clips.at(-1).currentTime>.04);
  await local.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await local.textContent('#state'),'已暫停');
  assert.ok(await local.evaluate(()=>window.clips.every(c=>c.paused)));
  await local.click('#start');
  await local.click('#start');
  assert.equal(await local.textContent('#state'),'已暫停');
  await local.click('#tune');
  await local.locator('#bpm').press('ArrowRight');
  await local.locator('#volume').press('ArrowLeft');
  await local.click('#save');
  assert.equal(await local.evaluate(()=>JSON.parse(localStorage.getItem('chairbreak.sound.v1')).bpm),74);
  assert.deepEqual(await local.evaluate(()=>Object.keys(localStorage)),['chairbreak.sound.v1']);
  await local.reload();
  assert.equal(await local.inputValue('#volume'),'54');
  assert.equal(await local.textContent('#left'),'20:00');
  await local.locator('#plan summary').first().click();
  await local.locator('#list summary').nth(3).press('Enter');
  assert.ok(await local.isVisible('#list li:nth-child(4) p'));
  assert.equal(await local.textContent('#name'),'腳跟輕點');
  await local.click('#info');
  await local.keyboard.press('Escape');
  await local.waitForSelector('#details',{state:'hidden'});
  // v1.1.0 dropdown courses (>=5 min), random break, language switch, switch confirmation, skip, body map and custom combo
  await local.selectOption('#course-select', 'eye-rest');
  assert.equal(await local.textContent('#left'),'05:00');
  assert.equal(await local.textContent('#time'),'00:40');
  await local.click('#start');
  assert.equal(await local.textContent('#state'),'跟練中');
  await local.selectOption('#course-select', 'hand-loosen');
  await local.waitForSelector('#switch-dialog[open]');
  await local.click('#switch-cancel');
  assert.equal(await local.textContent('#plan-title'),'視線離開一下');
  await local.selectOption('#course-select', 'hand-loosen');
  await local.click('#switch-confirm');
  assert.equal(await local.textContent('#plan-title'),'打完字，鬆鬆手');
  assert.equal(await local.textContent('#left'),'05:00');
  await local.click('#skip');
  assert.equal(await local.textContent('#number'),'02 / 06');
  await local.click('#btn-random');
  assert.equal(await local.textContent('#left'),'05:00');
  await local.selectOption('#lang', 'en');
  assert.equal(await local.textContent('#btn-random'),'Random Break');
  await local.selectOption('#lang', 'zh-TW');
  await local.click('#jump-parts');
  await local.locator('.zone-hotspot[data-zone="upper"]').click();
  await local.locator('#parts-list .part-add').nth(0).click();
  await local.locator('#parts-list .part-add').nth(1).click();
  await local.click('#custom-start');
  assert.equal(await local.textContent('#plan-title'),'隨手拼一輪');
  assert.equal(await local.textContent('#left'),'01:00');
  await local.click('#btn-breeze');
  check('local WAV playback, short courses, switch confirm, skip, body map, custom combo, mute, preferences, keyboard plan and help');
  await local.close();

  const p=await open(origin,true);
  const waitState = state => p.waitForFunction(s=>document.body.dataset.state===s,state);
  const advance = ms => p.evaluate(n=>{ window.fake+=n; },ms);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const cache = await p.evaluate(async()=>{
    const keys=await caches.keys();
    return (await (await caches.open(keys[0])).keys()).map(r=>new URL(r.url).pathname);
  });
  assert.equal(cache.filter(k=>k.endsWith('.wav')).length,12);
  assert.ok(!cache.some(k=>k.endsWith('.zip')));
  assert.equal((await p.request.get(origin+'/src/model.js')).status(),404);
  const zip=await p.request.get(origin+'/'+sourceName);
  assert.ok((await zip.body()).equals(await sourceArchive()));
  assert.equal(await (await p.request.get(origin+'/license.txt')).text(),await readFile(new URL('LICENSE',root),'utf8'));
  await p.context().setOffline(true);
  await p.reload();
  assert.equal(await p.evaluate(async paths=>{
    const ctx=new AudioContext();
    for(const path of paths.filter(k=>k.endsWith('.wav'))){
      const sound=await ctx.decodeAudioData(await (await fetch(path)).arrayBuffer());
      if(sound.duration<1) return false;
    }
    await ctx.close(); return true;
  },cache),true);
  check('offline reload, 12 WAVs decoded, verified source archive and license, no journal route');
  await p.click('#music');
  for (const track of ['voice','music','click']) {
    await p.click('#start');
    await p.waitForFunction(()=>{
      const meter=window.meters.at(-1);
      if(meter?.context.state!=='running') return false;
      const signal=new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(signal);
      return signal.some(s=>Math.abs(s)>.001);
    });
    await p.click('#start');
    await p.waitForFunction(()=>window.meters.every(m=>m.context.state==='closed'));
    await p.click('#'+track);
    if(track==='voice') await p.click('#music');
    if(track==='music') await p.click('#click');
  }
  assert.equal(await p.textContent('#notice'),'');
  check('independent offline audio signal for speech, original music and metronome');
  await p.click('#reset');
  await p.click('#voice');
  await p.click('#tune');
  await p.click('#preview');
  await p.waitForFunction(()=>window.meters.at(-1)?.context.state==='running');
  await p.waitForFunction(()=>document.querySelector('#preview').textContent==='試聽 8 秒',null,{timeout:10500});
  assert.equal(await p.textContent('#left'),'20:00');
  await p.click('#tune');
  await p.click('#mute');
  await p.click('#start');
  await advance(100000);
  await p.waitForFunction(()=>document.querySelector('#state').textContent==='放慢或休息');
  assert.equal(await p.textContent('#time'),'00:20');
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await waitState('paused');
  await advance(45000);
  await p.click('#start');
  await advance(20000);
  await p.waitForFunction(()=>document.querySelector('#name').textContent==='慢慢踏步');
  assert.equal(await p.textContent('#left'),'18:00');
  await p.click('#stop');
  await waitState('stopped');
  assert.match(await p.textContent('#cue'), /先休息/);
  await p.click('#reset');
  check('8-second preview, final 20 seconds of a step, background pause, resume, stop and reset');
  await p.check('#manual');
  await p.click('#start');
  await advance(200000);
  await waitState('waiting');
  assert.equal(await p.textContent('#time'),'03:00');
  await advance(90000);
  assert.equal(await p.textContent('#left'),'18:00');
  await p.click('#start');
  await p.uncheck('#manual');
  for (const [minutes,title] of [[3,'左右點地'],[2,'交替抬膝'],[2,'交替伸手'],[2,'腳跟向前'],[2,'擺臂踏步'],[2,'放慢腳步'],[3,'腳踝放鬆']]) {
    await advance(minutes*60000);
    await p.waitForFunction(t=>document.querySelector('#name').textContent===t,title);
  }
  await advance(120000);
  await waitState('done');
  assert.equal(await p.textContent('#left'),'00:00');
  assert.equal(await p.locator('#list li.past').count(),9);
  await p.click('#start');
  assert.equal(await p.textContent('#left'),'20:00');
  await p.click('#reset');
  assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),[]);
  assert.deepEqual(errors,[]);
  check('manual hold at boundary, 9-step completion with simulated elapsed time, restart, no automatic external requests or journal writes');
} finally {
  if (browser) await browser.close();
  server.kill();
}
