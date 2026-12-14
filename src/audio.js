// SPDX-License-Identifier: AGPL-3.0-only
// © 2026 Dennis.Z. Adapted from DailyWell 1.2.0 for ChairBreak on 2026-12-13.
// Original four-beat miniature. MIDI pitches: foundation, chord tones, upper melody.
const score = [
  [48, 55, 64, 71, 76], [43, 55, 62, 69, 74],
  [45, 52, 60, 67, 72], [41, 53, 60, 69, 76],
  [40, 55, 62, 67, 71], [45, 57, 64, 72, 79],
  [38, 53, 60, 65, 69], [43, 53, 62, 69, 74],
];
const pitch = midi => 440 * 2 ** ((midi - 69) / 12);

function tone(bus, at, hz, attack, tail, level) {
  const ctx = bus.context;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.frequency.value = hz;
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(level, at + attack);
  env.gain.exponentialRampToValueAtTime(0.00001, at + attack + tail);
  osc.connect(env).connect(bus);
  osc.start(at);
  osc.stop(at + attack + tail + 0.02);
}

function playBarBeat(bus, at, beat, interval, score) {
  const bar = Math.floor(beat / 4);
  const chord = score[bar % score.length];
  const part = beat % 4;
  if (!part) {
    // Low, slow attack chord under the soft plucked notes.
    for (const note of chord.slice(0, 4)) tone(bus, at, pitch(note), 0.45, interval * 7, 0.023);
  }
  const pattern = Math.floor(bar / 8) % 2 ? [1, 3, 2, 4] : [2, 1, 4, 3];
  const hz = pitch(chord[pattern[part]]);
  tone(bus, at, hz, 0.035, interval * 3, part === 2 ? 0.047 : 0.034);
  tone(bus, at, hz * 2, 0.012, interval, 0.007);
  if ((bar + part) % 3 === 0) tone(bus, at + 0.5 * interval, pitch(chord[3]), 0.07, interval * 2, 0.015);
}

function makePlayer(onError) {
  let ctx, master, music, click, speech, nextBeat, beat, scheduler;
  let settings, speaking = false, cueRevision = 0;
  const cache = new Map();

  function mix() {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (speech instanceof HTMLAudioElement) speech.volume = settings.volume / 100;
    master.gain.setTargetAtTime(settings.volume / 100, now, 0.02);
    music.gain.setTargetAtTime(settings.music ? (speaking ? 0.18 : 0.8) : 0, now, 0.06);
    click.gain.setTargetAtTime(settings.click ? (speaking ? 0.4 : 1) : 0, now, 0.01);
  }

  function schedule() {
    const now = ctx.currentTime;
    const interval = 60 / settings.bpm;
    if (nextBeat < now) nextBeat = now + 0.02; // never replay a backlog
    while (nextBeat < now + 0.13) {
      if (settings.music) playBarBeat(music, nextBeat, beat, interval, score);
      if (settings.click) tone(click, nextBeat, beat % 4 ? 660 : 990, 0.003, 0.095, 0.12);
      beat++;
      nextBeat += interval;
    }
  }

  function silenceSpeech() {
    cueRevision++;
    if (speech) {
      speech.onended = null;
      if (speech instanceof HTMLAudioElement) {
        speech.onerror = null;
        speech.pause();
      } else {
        speech.stop();
      }
      speech = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    speaking = false;
    mix();
  }

  function pickGentleVoice(langCode = 'zh-TW') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    if (/^en/i.test(langCode)) {
      return voices.find(v => /^en[-_]US/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)) || null;
    }
    if (/^ja/i.test(langCode)) {
      return voices.find(v => /^ja/i.test(v.lang)) || null;
    }
    return voices.find(v => /HsiaoChen|Meijia|國語|臺灣|台灣/i.test(v.name) && /zh/i.test(v.lang))
      || voices.find(v => /^zh[-_]TW/i.test(v.lang))
      || voices.find(v => /^zh[-_]Hant/i.test(v.lang))
      || voices.find(v => /^zh/i.test(v.lang))
      || null;
  }

  function sayText(text, langCode = 'zh-TW') {
    silenceSpeech();
    if (!text || !settings?.voice) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      return;
    }
    const revision = cueRevision;
    try {
      const utter = new SpeechSynthesisUtterance(text);
      const voice = pickGentleVoice(langCode);
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || langCode;
      utter.rate = 0.90;
      utter.pitch = 1.03;
      utter.volume = Math.max(0, Math.min(1, (settings.volume ?? 55) / 100));
      utter.onstart = () => {
        if (revision !== cueRevision) return;
        speaking = true;
        mix();
      };
      const done = () => {
        if (revision !== cueRevision) return;
        speaking = false;
        mix();
        if (!scheduler && ctx) {
          const closing = ctx;
          ctx = null;
          closing.close().catch(() => {});
        }
      };
      utter.onend = done;
      utter.onerror = done;
      speaking = true;
      mix();
      window.speechSynthesis.speak(utter);
    } catch {
      speaking = false;
      mix();
    }
  }

  function play(settingsNow) {
    settings = settingsNow;
    if (!settings.voice) silenceSpeech();
    if (!ctx && !settings.music && !settings.click && !settings.voice) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        master = ctx.createGain();
        music = ctx.createGain();
        click = ctx.createGain();
        master.gain.value = music.gain.value = click.gain.value = 0;
        music.connect(master);
        click.connect(master);
        master.connect(ctx.destination);
        nextBeat = ctx.currentTime + 0.04;
        beat = 0;
      }
      const current = ctx;
      if (ctx.state !== 'running') ctx.resume().catch(() => {
        if (ctx === current) onError('音訊未啟動，請暫停後再繼續。');
      });
      mix();
      if (!scheduler) {
        schedule();
        scheduler = setInterval(schedule, 50);
      }
    } catch {
      onError('裝置無法播放聲音，仍可跟著文字計時。');
    }
  }

  function voicePath(name, lang = 'zh-TW') {
    if (lang === 'zh-CN') return './src/voice-cn/' + name + '.mp3';
    if (lang === 'en') return './src/voice-en/' + name + '.mp3';
    if (lang === 'ja') return './src/voice-ja/' + name + '.mp3';
    return './src/voice-tw/' + name + '.wav';
  }

  async function say(name, lang = 'zh-TW') {
    silenceSpeech();
    if (!name || !ctx || !settings.voice) return;
    if (typeof ChairRoutine !== 'undefined' && ChairRoutine.voiceClipSet && !ChairRoutine.voiceClipSet.has(name)) {
      return;
    }
    const revision = cueRevision;
    const current = ctx;
    const path = voicePath(name, lang);
    const cacheKey = lang + ':' + name;
    function failed() {
      if (revision !== cueRevision || ctx !== current) return;
      silenceSpeech();
      onError('這段口令無法播放，請看畫面上的動作說明。');
      if (!scheduler) stop();
    }
    try {
      // file: pages cannot reliably fetch adjacent files. Native media can play
      // the very same audio files without CORS workarounds or an audio server.
      const localFile = location.protocol === 'file:';
      if (localFile) {
        speech = new Audio(path);
        speech.onerror = failed;
      } else {
        if (!cache.has(cacheKey)) {
          const response = await fetch(path);
          if (!response.ok) throw Error('Missing audio');
          cache.set(cacheKey, await current.decodeAudioData(await response.arrayBuffer()));
        }
        if (revision !== cueRevision || ctx !== current) return;
        speech = ctx.createBufferSource();
        speech.buffer = cache.get(cacheKey);
        speech.connect(master);
      }
      speech.onended = () => {
        if (revision !== cueRevision || ctx !== current) return;
        speech = null;
        speaking = false;
        mix();
        if (!scheduler) stop();
      };
      speaking = true;
      mix();
      if (localFile) await speech.play();
      else speech.start();
    } catch {
      failed();
    }
  }

  function stop(finalCue, finalSpokenText, langCode) {
    clearInterval(scheduler);
    scheduler = null;
    silenceSpeech();
    if (finalSpokenText && settings?.voice) {
      if (ctx) {
        settings = { ...settings, music: false, click: false };
        mix();
      }
      sayText(finalSpokenText, langCode);
      return;
    }
    if (!ctx) return;
    if (finalCue && settings.voice) {
      settings = { ...settings, music: false, click: false };
      mix();
      say(finalCue, langCode || 'zh-TW');
      return;
    }
    const closing = ctx;
    ctx = null;
    closing.close().catch(() => {});
  }

  return { play, say, sayText, stop };
}
