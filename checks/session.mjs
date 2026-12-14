// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import i18n from '../src/i18n.js';
import catalog from '../src/moves.js';
import lesson from '../src/routine.js';
import stage3d from '../src/scene3d.js';
import { sourceArchive, sourceName, sourceFiles, webFiles } from '../scripts/package.mjs';

const {
  routine, advanceRoutine, routinePosition, skipToNextStep,
  formatCountdown, formatDuration, voiceClips, voiceClipSet, totalSeconds,
  courses, courseMap, duration, createSingleMoveCourse, createCustomCourse, createRandomCourse,
} = lesson;
const { moves, moveMap, moveSources, bodyZones } = catalog;
const file = path => readFileSync(new URL('../' + path, import.meta.url));
const read = path => file(path).toString('utf8');

test('午後微風保留九段坐姿與暖身、律動、緩和時間', () => {
  assert.equal(totalSeconds, 1200);
  assert.deepEqual(routine.map(x => x.id), ['settle', 'warm', 'sway', 'march', 'reach', 'heel', 'swing', 'slow', 'relax']);
  assert.deepEqual(routine.map(x => x.seconds), [120, 180, 120, 120, 120, 120, 120, 180, 120]);
  assert.equal(voiceClips.length, 41);
  for (let n = 0; n < 1200; n++) {
    const p = routinePosition(n);
    assert.equal(p.totalLeft, 1200 - n);
    assert.equal(p.ease, p.remaining <= 20);
    assert.equal(p.step.phase, n < 300 ? '暖身' : n < 900 ? '律動' : '緩和');
    assert.ok(voiceClipSet.has(p.step.voiceId));
  }
});

test('逐段開始即使延遲也停在下一段開頭', () => {
  let start = 0;
  for (const [i, item] of routine.entries()) {
    const expected = start + item.seconds;
    assert.deepEqual(advanceRoutine(start, 5000, false), { elapsed: expected, waiting: i < 8 });
    assert.equal(routinePosition(expected - 0.2).index, i);
    assert.equal(routinePosition(expected).index, Math.min(i + 1, 8));
    start = expected;
  }
});

test('保留暫停的小數秒，倒數和全程結束不越界', () => {
  assert.equal(advanceRoutine(119.75, 0.3, true).elapsed, 120.05);
  assert.deepEqual(advanceRoutine(1199.99, 20, true), { elapsed: 1200, waiting: false });
  assert.equal(routinePosition(1200).done, true);
  assert.equal(routinePosition(1200).ease, false);
  assert.equal(formatCountdown(119.1), '02:00');
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(1200), '20:00');
  assert.equal(formatDuration(20), '20 秒');
  assert.equal(formatDuration(30), '30 秒');
  assert.equal(formatDuration(60), '1 分');
  assert.equal(formatDuration(80), '1 分 20 秒');
  assert.equal(formatDuration(1200), '20 分');
});

test('椅上運動資料庫涵蓋各部位、簡化版、安全限制與來源', () => {
  assert.ok(moves.length >= 20);
  const zoneIds = new Set(bodyZones.map(z => z.id));
  const coveredParts = new Set();
  for (const move of moves) {
    assert.ok(zoneIds.has(move.zone), move.id);
    assert.ok(move.parts.length > 0, move.id);
    for (const part of move.parts) coveredParts.add(part);
    assert.ok(move.cue.length >= 10, move.id);
    assert.ok(move.voiceCue && move.voiceCue.length >= 15, move.id + ' missing voiceCue');
    assert.ok(move.easy.length >= 5, move.id);
    assert.ok(move.caution.length >= 5, move.id);
    assert.equal(move.easeSeconds, 0, move.id);
    assert.ok(voiceClipSet.has(move.voiceId), move.id + ' missing valid PrimeTTS voiceId');
    assert.ok(move.sources.length > 0, move.id);
    for (const s of move.sources) assert.ok(moveSources[s], `${move.id} missing source ${s}`);
  }
  for (const requiredPart of [
    '手指', '拇指', '手掌', '手腕', '前臂', '手肘', '上臂',
    '肩膀', '肩胛', '頸部', '胸部', '背部', '腰部', '軀幹',
    '髖部', '臀部', '大腿', '膝部', '小腿', '腳踝', '腳掌', '腳趾',
    '眼睛', '眉間', '臉頰', '嘴唇', '下顎', '耳朵', '鼻子', '自然呼吸',
  ]) {
    assert.ok(coveredParts.has(requiredPart), 'Missing body part: ' + requiredPart);
  }
});

test('八套辦公室課程與午後微風皆為 5 分鐘以上、無放慢衝突、含語音與看遠收尾', () => {
  assert.equal(courses.length, 9);
  const expectedDurations = {
    'eye-rest': 300,
    'hand-loosen': 300,
    'shoulder-drop': 360,
    'shoes-on': 420,
    'full-quick': 600,
    'desk-props': 360,
    'breath-rhythm': 300,
    'keyboard-reset': 360,
    'breeze': 1200,
  };
  for (const [id, secs] of Object.entries(expectedDurations)) {
    const course = courseMap[id];
    assert.ok(course, 'Missing course ' + id);
    const total = duration(course.steps);
    assert.equal(total, secs, id);
    assert.ok(total >= 300, id + ' must be at least 5 minutes');
  }
  assert.deepEqual(moveMap.B1.breathGuide, { inhale: 4, exhale: 4 });
  assert.deepEqual(moveMap.B2.breathGuide, { inhale: 4, exhale: 6 });
  const eye = courseMap['eye-rest'];
  assert.equal(eye.steps.at(-1).id, 'F3');
  assert.equal(eye.steps.at(-1).lookAway, true);
  for (let t = 0; t <= 300; t++) {
    const pos = routinePosition(t, eye.steps);
    assert.equal(pos.ease, false, 'Office course step must never enter ease-down at t=' + t);
  }
  assert.deepEqual(advanceRoutine(0, 60, false, eye.steps), { elapsed: 40, waiting: true });
  assert.deepEqual(advanceRoutine(40, 80, false, eye.steps), { elapsed: 90, waiting: true });
  assert.deepEqual(advanceRoutine(260, 80, false, eye.steps), { elapsed: 300, waiting: false });

  for (const course of courses) {
    assert.equal(course.hasVoice, true, course.id);
    assert.ok(course.voiceCues?.ready && course.voiceCues?.end, course.id);
    assert.ok(course.steps.every(s => voiceClipSet.has(s.voiceId)), course.id);
  }
});

test('略過段落、單項部位練習與隨手拼一輪自訂組合', () => {
  const hands = courseMap['hand-loosen'];
  assert.deepEqual(skipToNextStep(5, hands.steps), { elapsed: 50, index: 1, done: false });
  assert.deepEqual(skipToNextStep(50, hands.steps), { elapsed: 100, index: 2, done: false });
  assert.deepEqual(skipToNextStep(260, hands.steps), { elapsed: 300, index: 5, done: true });

  const solo = createSingleMoveCourse('S3');
  assert.equal(solo.steps.length, 1);
  assert.equal(solo.steps[0].id, 'S3');
  assert.equal(solo.hasVoice, true);
  assert.equal(solo.steps[0].voiceId, 'neck-turn');
  assert.deepEqual(skipToNextStep(10, solo.steps), { elapsed: 30, index: 0, done: true });

  const custom = createCustomCourse(['F1', 'H2', 'S1', 'H2', 'L1', 'L2', 'L3', 'F3']);
  assert.equal(custom.steps.length, 6);
  assert.deepEqual(custom.steps.map(s => s.id), ['F1', 'H2', 'S1', 'L1', 'L2', 'L3']);
  assert.equal(duration(custom.steps), 170);
  assert.ok(moveMap['T2'] && moveMap['L7']);

  const rnd = createRandomCourse(() => 0.5);
  assert.equal(rnd.kind, 'random');
  assert.equal(rnd.steps.length, 5);
  assert.equal(duration(rnd.steps), 300);
  assert.equal(new Set(rnd.steps.map(s => s.id)).size, 5);
});

test('繁中、簡中、英、日四語字典與全部動作翻譯完整', () => {
  assert.deepEqual(i18n.languages.map(l => l.id), ['zh-TW', 'zh-CN', 'en', 'ja']);
  for (const lang of ['zh-TW', 'zh-CN', 'en', 'ja']) {
    const u = i18n.getUI(lang);
    assert.ok(u.start && u.stop && u.randomBreak && u.breezePrimary, lang);
    for (const c of courses) {
      const lc = i18n.localizeCourse(c, lang);
      assert.ok(lc.title && lc.summary, `${lang}:${c.id}`);
    }
    for (const s of [...moves, ...routine]) {
      const ls = i18n.localizeStep(s, lang);
      assert.ok(ls.title && ls.cue, `${lang}:${s.id}`);
    }
  }
  assert.equal(i18n.localizeCourse(courseMap.breeze, 'en').title, 'Afternoon Breeze');
  assert.equal(i18n.localizeCourse(courseMap.breeze, 'ja').title, '午後のそよ風');
  assert.equal(i18n.localizeCourse(courseMap.breeze, 'zh-CN').title, '午后微风');
  assert.ok(webFiles.includes('src/i18n.js'));
  for (const dir of ['voice-cn', 'voice-en', 'voice-ja']) {
    const mp3s = readdirSync(new URL('../src/' + dir + '/', import.meta.url)).sort();
    assert.deepEqual(mp3s, voiceClips.map(id => id + '.mp3').sort(), dir);
    for (const id of voiceClips) {
      assert.ok(file('src/' + dir + '/' + id + '.mp3').length > 4000, `${dir}/${id}.mp3`);
    }
  }
});

test('所有 37 項動作皆有對應的 Three.js 3D 畫面與鏡頭設定', () => {
  const allIds = [...moves.map(m => m.id), ...routine.map(s => s.id)];
  assert.equal(allIds.length, 37);
  for (const id of allIds) {
    const cfg = stage3d.moveConfigs[id];
    assert.ok(cfg, 'Missing 3D animation config for move: ' + id);
    assert.ok(stage3d.cameraPresets[cfg.camera], 'Invalid camera preset for ' + id);
  }
  assert.equal(stage3d.moveConfigs.H1.camera, 'fingers');
  assert.equal(stage3d.moveConfigs.H2.camera, 'fingers');
  assert.equal(stage3d.moveConfigs.L1.camera, 'feet');
  assert.equal(stage3d.moveConfigs.L4.camera, 'feet');
  assert.equal(stage3d.moveConfigs.F1.camera, 'face');
  assert.ok(webFiles.includes('src/vendor/three.min.js'));
  assert.ok(webFiles.includes('src/vendor/THREE-LICENSE.txt'));
  assert.ok(webFiles.includes('src/scene3d.js'));
});

test('四十一句注音稿和有聲 WAV 一一對應，試聽可播完整句', () => {
  const rows = read('scripts/voice-tw.tsv').trim().split(/\r?\n/).map(line => line.split('\t'));
  assert.deepEqual(rows.map(r => r[0]), voiceClips);
  const files = readdirSync(new URL('../src/voice-tw/', import.meta.url));
  assert.deepEqual(files.sort(), voiceClips.map(id => id + '.wav').sort());
  for (const [id, text, phonemes] of rows) {
    assert.equal(text.length, phonemes.split(' ').length, id);
    const data = file('src/voice-tw/' + id + '.wav');
    assert.equal(data.toString('ascii', 8, 12), 'WAVE');
    assert.equal(data.readUInt16LE(20), 1);
    assert.equal(data.readUInt16LE(22), 1);
    assert.equal(data.readUInt32LE(24), 16000);
    assert.equal(data.readUInt16LE(34), 16);
    const offset = data.indexOf('data') + 8;
    const seconds = (data.length - offset) / 32000;
    let peak = 0;
    for (let n = offset; n < data.length; n += 2) peak = Math.max(peak, Math.abs(data.readInt16LE(n)));
    assert.ok(peak > 1000 && peak < 32767, id);
    assert.ok(seconds > 1 && seconds < (id === 'settle' ? 8 : 20), id);
  }
});

test('部署清單和原始碼包都僅含本資料夾的檔案', async () => {
  assert.ok(sourceFiles.every(p => !p.startsWith('/') && !p.includes('..')));
  assert.ok(webFiles.every(p => sourceFiles.includes(p)));
  assert.equal(webFiles.filter(p => p.endsWith('.wav')).length, 41);
  assert.equal(webFiles.filter(p => p.endsWith('.mp3')).length, 123);
  for (const path of webFiles.filter(p => /\.(js|html|css)$/.test(p))) {
    assert.doesNotMatch(read(path), /pressure-journal|dailywell\.sound|\/\.\.\/|127\.0\.0\.1:4173|standingRoutine|wallRoutine|matRoutine/);
  }
  assert.equal(createHash('sha256').update(file('LICENSE')).digest('hex'),
    '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0');
  const zip = await sourceArchive();
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  assert.equal(zip.readUInt16LE(zip.length - 12), sourceFiles.length);
  assert.equal(sourceName, 'ChairBreak-v1.1.0-source.zip');
});
