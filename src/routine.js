// SPDX-License-Identifier: AGPL-3.0-only
// © 2026 Dennis.Z. Adapted from DailyWell 1.2.0 for ChairBreak on 2026-12-13.
const catalog = typeof ChairMoves !== 'undefined'
  ? ChairMoves
  : (typeof require === 'function' ? require('./moves.js') : { moves: [], moveMap: {}, bodyZones: [], moveSources: {} });

const routine = [
  { id: 'settle', voiceId: 'settle', phase: '暖身', title: '腳跟輕點', seconds: 120, easeSeconds: 20, category: '一般活動',
    cue: '坐穩，雙腳平放。腳尖貼地，輪流抬起腳跟再放下。',
    easy: '縮小抬起高度，照自己的節奏慢慢點。',
    caution: '雙腳穩踩地面，不適就停。', sources: ['B', 'AHA'] },
  { id: 'warm', voiceId: 'warm', phase: '暖身', title: '慢慢踏步', seconds: 180, easeSeconds: 20, category: '一般活動',
    cue: '手扶椅面兩側，左右腳輪流抬起。從小步開始。',
    easy: '只輕抬腳跟，腳尖留在地上。',
    caution: '保持椅子穩固，不要後仰。', sources: ['B', 'AHA'] },
  { id: 'sway', voiceId: 'sway', phase: '律動', title: '左右點地', seconds: 120, easeSeconds: 20, category: '一般活動',
    cue: '右腳往右輕點再收回，換左腳。上身坐穩。',
    easy: '縮小往外點的距離，手扶椅面輔助平衡。',
    caution: '留意椅子兩側空間，避免踢到桌腳。', sources: ['B'] },
  { id: 'march', voiceId: 'march', phase: '律動', title: '交替抬膝', seconds: 120, easeSeconds: 20, category: '一般活動',
    cue: '扶穩椅子，左右膝輪流輕抬。放下再換邊。',
    easy: '抬起一點點即可，不撞到桌底。',
    caution: '膝蓋或髖部不適就改回原地輕點。', sources: ['B', 'C'] },
  { id: 'reach', voiceId: 'reach', phase: '律動', title: '交替伸手', seconds: 120, easeSeconds: 20, category: '一般活動',
    cue: '雙腳平踩，左右手輪流向前輕推，再慢慢收回。',
    easy: '只往前伸一半，保留手肘微彎。',
    caution: '肩膀放鬆不聳肩，不鎖死手肘。', sources: ['C'] },
  { id: 'heel', voiceId: 'heel', phase: '律動', title: '腳跟向前', seconds: 120, easeSeconds: 20, category: '一般活動',
    cue: '一腳向前伸，腳跟輕點地面再收回。左右交替。',
    easy: '縮小伸出的距離，腳跟輕觸地面就好。',
    caution: '坐穩椅面，不向後滑動。', sources: ['B', 'C'] },
  { id: 'swing', voiceId: 'swing', phase: '律動', title: '擺臂踏步', seconds: 120, easeSeconds: 20, category: '一般活動',
    cue: '原地輕踏，雙臂自然前後擺。需要支撐就扶椅。',
    easy: '手放椅面只輕踏雙腳，或只輕鬆擺動雙臂。',
    caution: '保持自然呼吸，不勉強加速。', sources: ['B'] },
  { id: 'slow', voiceId: 'slow', phase: '緩和', title: '放慢腳步', seconds: 180, easeSeconds: 20, category: '一般活動',
    cue: '手扶椅面，腳步漸漸變小、變慢。保持自然呼吸。',
    easy: '直接坐著輕點腳跟，讓呼吸慢慢平穩。',
    caution: '不憋氣，覺得累就坐著休息。', sources: ['AHA'] },
  { id: 'relax', voiceId: 'relax', phase: '緩和', title: '腳踝放鬆', seconds: 120, easeSeconds: 20, category: '一般活動',
    cue: '雙腳輪流輕抬腳跟，慢慢放回地面。放鬆雙肩。',
    easy: '雙腳平放休息，只輕輕放鬆肩膀和手掌。',
    caution: '緩慢動作，讓身體回到平靜。', sources: ['B', 'AHA'] },
];

const voiceClips = [
  ...routine.map(item => item.id), 'rest', 'ready', 'end',
  ...catalog.moves.map(item => item.voiceId).filter(Boolean),
  'eye-end',
];
const voiceClipSet = new Set(voiceClips);

const duration = steps => steps.reduce((sum, item) => sum + item.seconds, 0);
const totalSeconds = duration(routine);
const easeSeconds = 20;

function pickSteps(entries) {
  return entries.map(entry => {
    const [id, seconds] = Array.isArray(entry) ? entry : [entry, null];
    const base = catalog.moveMap[id];
    if (!base) throw Error('Unknown move id: ' + id);
    return { ...base, seconds: seconds ?? base.seconds, easeSeconds: base.easeSeconds ?? 0 };
  });
}

const courses = [
  {
    id: 'eye-rest',
    title: '視線離開一下',
    shortLabel: '5分 視線離開',
    context: '盯著螢幕很久',
    moment: '看完長文件或開完視訊後',
    summary: '先鬆開緊繃的肩頸，再放鬆眉間下顎、聆聽周圍聲音與自然呼吸，最後把視線放遠休息。',
    completionHint: '眼睛與肩頸剛徹底喘了口氣。下次寫完長信，可以再來鬆鬆手。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'eye-end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '視線休息時間到了，不急，準備好再看回螢幕。辛苦了。',
    },
    steps: pickSteps([['S1', 40], ['S3', 50], ['F1', 50], ['F2', 50], ['S2', 40], ['F1', 30], ['F3', 40]]),
  },
  {
    id: 'hand-loosen',
    title: '打完字，鬆鬆手',
    shortLabel: '5分 鬆鬆手',
    context: '剛寫完一封信',
    moment: '寄出長信或寫完一段文件後',
    summary: '從手指、手掌、手腕、前臂與上臂一路舒展到肩膀與胸口，完整放鬆打字疲勞。',
    completionHint: '雙手與肩胸剛舒展完一輪。下次講完電話，可以換做「肩膀放下來」。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '雙手放鬆完成囉。謝謝你照顧自己的身體，慢慢回到工作吧。',
    },
    steps: pickSteps([['H1', 50], ['H2', 50], ['H3', 50], ['H4', 50], ['S1', 50], ['S4', 50]]),
  },
  {
    id: 'shoulder-drop',
    title: '肩膀放下來',
    shortLabel: '6分 放肩膀',
    context: '剛結束通話',
    moment: '掛掉電話或結束討論後',
    summary: '溫和活動肩膀、輕轉頸部、展開胸口並舒展肩胛與上背軀幹，把聳起的雙肩徹底放沉。',
    completionHint: '肩膀與背部放輕鬆了一點。待會盯螢幕久了，記得讓視線看遠一下。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '肩膀放輕鬆了一點。給自己一個小肯定，隨時可以繼續。',
    },
    steps: pickSteps([['S1', 60], ['S2', 60], ['S3', 60], ['S4', 60], ['T2', 60], ['T1', 60]]),
  },
  {
    id: 'shoes-on',
    title: '鞋子不用脫',
    shortLabel: '7分 鞋子不用脫',
    context: '桌子下面還有空間',
    moment: '久坐一陣子、想動動雙腿時',
    summary: '全程穿著鞋、坐在椅子上從腳趾、腳掌、小腿、腳踝、膝蓋一路動到髖部與臀部。太擠可隨時略過。',
    completionHint: '下半身剛換換姿勢。有機會也起來倒杯水走幾步，椅子活動只是其中一個選項。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '下半身剛換換姿勢。有機會也起來喝口水走幾步，辛苦了。',
    },
    steps: pickSteps([['L1', 60], ['L2', 60], ['L3', 60], ['L4', 60], ['L5', 60], ['L6', 60], ['L7', 60]]),
  },
  {
    id: 'full-quick',
    title: '從手到腳動一輪',
    shortLabel: '10分 全身一輪',
    context: '下一場會議前',
    moment: '兩場會議之間或午休前的完整空檔',
    summary: '精選 10 個坐姿動作各 1 分鐘，從手掌、肩頸、軀幹一路動到腿腳，10 分鐘喚醒全身精神。',
    completionHint: '從手到腳都輕輕動過了。深呼吸一下，輕鬆迎接下一段工作。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '從手到腳都輕輕動過一輪了。深呼吸一下，輕鬆迎接下一段工作。',
    },
    steps: pickSteps([['H1', 60], ['H3', 60], ['S1', 60], ['S4', 60], ['T1', 60], ['L2', 60], ['L3', 60], ['L5', 60], ['L6', 60], ['S2', 60]]),
  },
  {
    id: 'desk-props',
    title: '桌邊小物動一動',
    shortLabel: '6分 桌邊小物',
    context: '桌上剛好有水壺與電腦',
    moment: '不想離開座位，順手用礦泉水、桌子、椅子與螢幕放鬆',
    summary: '運用手邊的水壺、桌面、穩固椅子與螢幕，依序伸展背部、滾動掌心、輕舉水壺、拉長背脊並越過螢幕看遠。',
    completionHint: '桌邊小物幫你完成了 6 分鐘活動。順手喝口溫水，再輕鬆回到工作吧。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'eye-end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '桌邊小物活動完成囉，順手喝口水，慢慢回到螢幕前吧。',
    },
    steps: pickSteps([['P3', 60], ['P2', 60], ['P1', 60], ['P4', 60], ['P6', 60], ['P5', 60]]),
  },
  {
    id: 'breath-rhythm',
    title: '跟著節拍好好呼吸',
    shortLabel: '5分 節拍呼吸',
    context: '思緒有點亂、想靜一下',
    moment: '開完高壓會議或需要轉換心情時',
    summary: '搭配輕音樂與節拍進行四拍吸四拍吐、四拍吸六拍慢吐，加上肩頸與臉部放鬆，幫大腦溫柔降速。',
    completionHint: '呼吸慢下來了，節奏也回到自己身上。不必急著衝刺，一步一步來就好。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '節拍呼吸結束了。感受平穩的節奏，隨時可以再回來。',
    },
    steps: pickSteps([['S1', 50], ['B1', 70], ['F1', 50], ['B2', 80], ['F2', 50]]),
  },
  {
    id: 'keyboard-reset',
    title: '離開滑鼠鍵盤充個電',
    shortLabel: '6分 鍵盤重置',
    context: '連續打字用滑鼠很久',
    moment: '寫完長報告或連續操作電腦超過一小時',
    summary: '先把手離開鍵盤與滑鼠，結合桌緣沉肩、手指手腕活動、水壺滾掌、節拍呼吸與越過螢幕看遠，全面重置手感與眼力。',
    completionHint: '雙手、呼吸與眼睛都重新充好電了。記得以後每寫完一段就讓手指歇一下。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'eye-end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '雙手與視線都充好電囉，慢慢回到自己的工作節奏吧。',
    },
    steps: pickSteps([['P6', 60], ['H1', 60], ['H2', 60], ['P2', 60], ['B1', 60], ['P5', 60]]),
  },
  {
    id: 'breeze',
    title: '午後微風',
    shortLabel: '20分 午後微風',
    context: '想完整動 20 分鐘',
    moment: '午後提神或下班前的完整跟練',
    summary: '原版 9 段坐姿跟練（暖身 5 分、律動 10 分、緩和 5 分），每段最後 20 秒可放慢休息。',
    completionHint: '20 分鐘的午後微風告一段落。請坐穩喝口水，慢慢回到自己的節奏。',
    hasVoice: true,
    voiceCues: { rest: 'rest', ready: 'ready', end: 'end' },
    steps: routine,
  },
];

const courseMap = Object.fromEntries(courses.map(item => [item.id, item]));

function createSingleMoveCourse(moveId) {
  const move = catalog.moveMap[moveId];
  if (!move) throw Error('Unknown move id: ' + moveId);
  return {
    id: 'single-' + move.id,
    kind: 'single',
    title: move.title,
    shortLabel: '單項練習',
    context: '只想動這裡 · ' + move.parts.join('、'),
    moment: '工作空檔單項活動',
    summary: move.cue,
    completionHint: '剛活動了「' + move.title + '」。覺得還想動的話，可以再挑一個部位或直接回去工作。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: move.id === 'F3' ? 'eye-end' : 'end' },
    spokenCues: {
      ready: '準備好再按開始。',
      end: '這項小活動完成了。謝謝你留一點時間給自己。',
    },
    steps: [{ ...move, easeSeconds: move.easeSeconds ?? 0 }],
  };
}

function createRandomCourse(rng = Math.random) {
  const byZone = { hands: [], upper: [], lower: [], senses: [] };
  for (const m of catalog.moves) {
    if (byZone[m.zone]) byZone[m.zone].push(m.id);
  }
  const pickOne = arr => arr[Math.floor(rng() * arr.length) % arr.length];
  const chosen = [];
  for (const z of ['hands', 'upper', 'lower', 'senses']) {
    if (byZone[z].length) chosen.push(pickOne(byZone[z]));
  }
  const rest = catalog.moves.map(m => m.id).filter(id => !chosen.includes(id));
  if (rest.length) chosen.push(pickOne(rest));
  const steps = chosen.map(id => ({ ...catalog.moveMap[id], seconds: 60, easeSeconds: 0 }));
  // Keep any look-away move at the end so users don't have to watch the screen mid-break.
  steps.sort((a, b) => Number(Boolean(a.lookAway)) - Number(Boolean(b.lookAway)));
  const endsWithLookAway = Boolean(steps.at(-1)?.lookAway);
  return {
    id: 'random-' + steps.map(s => s.id).join('-'),
    kind: 'random',
    title: '隨機動一動',
    shortLabel: '5分 隨機動一動',
    context: '隨機搭配 5 分鐘坐姿活動',
    moment: '不想選課時，交給系統隨機配一輪',
    summary: steps.map(s => s.title).join(' → '),
    completionHint: '剛完成一輪 5 分鐘隨機活動。想換個組合再按一次「隨機動一動」就好。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: endsWithLookAway ? 'eye-end' : 'end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '五分鐘隨機活動完成了，辛苦了！',
    },
    steps,
  };
}

function createCustomCourse(moveIds) {
  const uniqueIds = [...new Set(moveIds)].filter(id => catalog.moveMap[id]).slice(0, 6);
  if (!uniqueIds.length) throw Error('Custom course requires at least one valid move id');
  const steps = pickSteps(uniqueIds);
  return {
    id: 'custom-' + uniqueIds.join('-'),
    kind: 'custom',
    title: '隨手拼一輪',
    shortLabel: '自訂組合',
    context: '自訂 ' + steps.length + ' 項坐姿活動',
    moment: '依當下空檔自由搭配',
    summary: steps.map(s => s.title).join(' → '),
    completionHint: '剛完成你挑的 ' + steps.length + ' 個小活動。不記分、不催促，下次有空再來。',
    hasVoice: true,
    voiceCues: { ready: 'ready', end: 'end' },
    spokenCues: {
      ready: '這一段完成了，慢慢喘口氣，準備好再按開始下一段。',
      end: '你挑的這一輪小活動完成了。輕鬆喘口氣，下次有空再來。',
    },
    steps,
  };
}

function routinePosition(elapsed, steps = routine) {
  const total = duration(steps);
  const time = Math.max(0, Math.min(total, elapsed));
  let start = 0;
  for (const [index, step] of steps.entries()) {
    const end = start + step.seconds;
    if (time < end || index === steps.length - 1) {
      const remaining = Math.ceil(end - time);
      const stepEase = step.easeSeconds ?? 0;
      return {
        index,
        step,
        start,
        end,
        remaining,
        totalLeft: Math.ceil(total - time),
        ease: stepEase > 0 && remaining > 0 && remaining <= stepEase,
        done: time === total,
      };
    }
    start = end;
  }
}

// Manual mode stops exactly at the current boundary even after a delayed tick.
function advanceRoutine(anchor, delta, continuous, steps = routine) {
  const total = duration(steps);
  const ceiling = continuous ? total : routinePosition(anchor, steps).end;
  const elapsed = Math.min(ceiling, anchor + Math.max(0, delta));
  return { elapsed, waiting: !continuous && elapsed === ceiling && ceiling < total };
}

function skipToNextStep(elapsed, steps = routine) {
  const total = duration(steps);
  const here = routinePosition(elapsed, steps);
  if (here.done || here.index >= steps.length - 1) {
    return { elapsed: total, index: steps.length - 1, done: true };
  }
  return { elapsed: here.end, index: here.index + 1, done: false };
}

function formatCountdown(value) {
  const seconds = Math.max(0, Math.ceil(value));
  const pad = n => String(n).padStart(2, '0');
  return pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return s + ' 秒';
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return rem ? `${mins} 分 ${rem} 秒` : `${mins} 分`;
}

const ChairRoutine = {
  routine,
  totalSeconds,
  easeSeconds,
  voiceClips,
  voiceClipSet,
  duration,
  courses,
  courseMap,
  createSingleMoveCourse,
  createCustomCourse,
  createRandomCourse,
  routinePosition,
  advanceRoutine,
  skipToNextStep,
  formatCountdown,
  formatDuration,
};
if (typeof globalThis !== 'undefined') globalThis.ChairRoutine = ChairRoutine;
if (typeof module !== 'undefined') module.exports = ChairRoutine;
