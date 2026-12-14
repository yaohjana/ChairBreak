// SPDX-License-Identifier: AGPL-3.0-only
// © 2026 Dennis.Z. Adapted from DailyWell 1.2.0 for ChairBreak on 2026-12-13.
(() => {
  'use strict';
  const {
    courses, courseMap, duration, createSingleMoveCourse, createCustomCourse, createRandomCourse,
    routinePosition, advanceRoutine, skipToNextStep, formatCountdown,
  } = ChairRoutine;
  const { moves, moveMap, bodyZones, moveSources } = ChairMoves;
  const { languages, getUI, localizeCourse, localizeStep, formatDurationLocalized } = ChairI18n;

  const $ = id => document.getElementById(id);
  const put = (node, value) => { if (node && node.textContent !== value) node.textContent = value; };
  const report = message => put($('notice'), message);
  const player = makePlayer(report);
  const stage3d = typeof ChairStage3D !== 'undefined'
    ? ChairStage3D.createStage3D($('stage3d'))
    : { supported: false, setMove() {}, setState() {}, setBpm() {}, toggleAngle() { return 'front'; }, toggleZoom() { return '全身坐姿'; }, getCameraKey() { return 'full'; } };

  const switches = ['voice', 'music', 'click'];
  const sliders = ['bpm', 'volume'];
  const soundKey = 'chairbreak.sound.v1';
  const pressed = id => $(id).getAttribute('aria-pressed') === 'true';
  const toggle = id => $(id).setAttribute('aria-pressed', String(!pressed(id)));
  const two = n => String(n).padStart(2, '0');

  let currentLang = 'zh-TW';
  let activeCourse = courseMap.breeze;
  let activeTab = 'steps';
  let activeZone = 'all';
  let angle3dState = 'front';
  let customIds = [];
  let pendingCourse = null;
  let pendingTab = null;

  let rows = [];
  let elapsed = 0, started = 0, anchor = 0;
  let state = 'ready', manual = false;
  let ticker = null, previewTimer = null;

  const t = () => getUI(currentLang);
  const langMeta = () => languages.find(l => l.id === currentLang) || languages[0];
  const isMandarin = () => currentLang === 'zh-TW' || currentLang === 'zh-CN';
  const fmtDur = secs => formatDurationLocalized(secs, currentLang);
  const currentSteps = () => activeCourse.steps;

  if (stage3d.supported && $('angle3d')) {
    $('angle3d').hidden = false;
    $('angle3d').addEventListener('click', () => {
      angle3dState = stage3d.toggleAngle();
      put($('angle3d'), angle3dState === 'side' ? t().frontView : t().sideView);
    });
  }
  if (stage3d.supported && $('zoom3d')) {
    $('zoom3d').hidden = false;
    $('zoom3d').addEventListener('click', () => {
      stage3d.toggleZoom();
      put($('zoom3d'), t().cameras[stage3d.getCameraKey()] || t().cameras.full);
    });
  }

  function settings() {
    return {
      voice: pressed('voice'),
      music: pressed('music'),
      click: pressed('click'),
      bpm: Number($('bpm').value),
      volume: Number($('volume').value),
    };
  }
  function soundEnabled() {
    return !pressed('mute') && Number($('volume').value) > 0 && switches.some(pressed);
  }
  function speak() {
    const here = routinePosition(elapsed, currentSteps());
    if (here.done || !soundEnabled() || !pressed('voice')) return;
    const clip = here.ease ? activeCourse.voiceCues?.rest : here.step.voiceId;
    if (clip) {
      player.say(clip, currentLang);
      return;
    }
    const loc = localizeStep(here.step, currentLang);
    const text = here.ease ? t().easeCue : (loc.title + '. ' + loc.cue);
    if (text) player.sayText(text, langMeta().speechLang);
  }
  function updateAudio(repeatCue = false) {
    if (!soundEnabled()) {
      stopPreview();
      player.stop();
      return;
    }
    if (state === 'playing' || previewTimer) {
      player.play(settings());
      if (repeatCue && pressed('voice')) {
        if (previewTimer) player.say('settle', currentLang);
        else speak();
      }
    }
  }

  function formatSources(ids) {
    if (!ids?.length) return '';
    return ids.map(id => moveSources[id] ? `${id} ${moveSources[id].name}` : id).join(' · ');
  }

  function buildCourseDropdown() {
    const sel = $('course-select');
    sel.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = t().otherCourses;
    sel.append(placeholder);

    const others = courses.filter(c => c.id !== 'breeze');
    for (const course of others) {
      const loc = localizeCourse(course, currentLang);
      const opt = document.createElement('option');
      opt.value = course.id;
      opt.textContent = loc.shortLabel || `${fmtDur(duration(course.steps))} ${loc.title}`;
      sel.append(opt);
    }
    sel.value = courseMap[activeCourse.id] && activeCourse.id !== 'breeze' ? activeCourse.id : '';
    sel.dataset.active = String(Boolean(sel.value));
  }

  function buildCourseCards() {
    const container = $('course-cards');
    container.replaceChildren();
    // Put 20-min Afternoon Breeze first as primary, followed by the 8 office courses
    const ordered = [courseMap.breeze, ...courses.filter(c => c.id !== 'breeze')];
    for (const course of ordered) {
      const loc = localizeCourse(course, currentLang);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'course-card';
      btn.dataset.courseId = course.id;
      btn.setAttribute('aria-pressed', String(course.id === activeCourse.id));
      const total = duration(course.steps);

      const head = document.createElement('div');
      head.className = 'course-card-head';
      const title = document.createElement('strong');
      title.textContent = loc.title;
      const badges = document.createElement('div');
      badges.className = 'course-card-badges';
      const durBadge = document.createElement('span');
      durBadge.className = 'badge';
      durBadge.textContent = fmtDur(total);
      badges.append(durBadge);
      head.append(title, badges);

      const moment = document.createElement('span');
      moment.className = 'course-card-moment';
      moment.textContent = loc.context + ' · ' + loc.moment;

      const desc = document.createElement('span');
      desc.className = 'course-card-desc';
      desc.textContent = loc.summary;

      btn.append(head, moment, desc);
      btn.addEventListener('click', () => requestCourseSwitch(course, 'steps'));
      container.append(btn);
    }
  }

  function syncCourseSelectionUI() {
    $('btn-breeze').setAttribute('aria-pressed', String(activeCourse.id === 'breeze'));
    $('btn-random').setAttribute('aria-pressed', String(activeCourse.kind === 'random'));
    const sel = $('course-select');
    const isOtherBuiltIn = Boolean(courseMap[activeCourse.id] && activeCourse.id !== 'breeze');
    sel.value = isOtherBuiltIn ? activeCourse.id : '';
    sel.dataset.active = String(isOtherBuiltIn);
    for (const el of document.querySelectorAll('.course-card[data-course-id]')) {
      el.setAttribute('aria-pressed', String(el.dataset.courseId === activeCourse.id));
    }
    const isPartCourse = activeCourse.kind === 'single' || activeCourse.kind === 'custom';
    $('jump-parts').setAttribute('aria-pressed', String(activeTab === 'parts' || isPartCourse));
  }

  function buildPlan() {
    rows = [];
    $('track').replaceChildren();
    $('list').replaceChildren();
    const steps = currentSteps();
    const total = duration(steps);
    const locCourse = localizeCourse(activeCourse, currentLang);
    const voiceLabel = isMandarin() ? t().voiceBadge : t().voiceWebBadge;

    put($('plan-title'), locCourse.title);
    put($('plan-meta'), `${t().stepCount(steps.length)} · ${fmtDur(total)}`);
    put($('course-context'), `${locCourse.context}｜${locCourse.summary}`);
    put($('plan-note'), activeCourse.id === 'breeze' ? t().planNoteBreeze : t().planNoteOffice);
    put($('course-badge'), locCourse.title);
    document.title = t().pageTitlePrefix + locCourse.title;

    for (const [i, rawStep] of steps.entries()) {
      const step = localizeStep(rawStep, currentLang);
      const bar = document.createElement('span');
      bar.style.flex = step.seconds;
      const fill = document.createElement('i');
      bar.append(fill);
      $('track').append(bar);

      const row = document.createElement('li');
      const panel = document.createElement('details');
      const summary = document.createElement('summary');
      const ordinal = document.createElement('span');
      ordinal.className = 'ordinal';
      ordinal.textContent = two(i + 1);
      const title = document.createElement('strong');
      title.textContent = step.title;
      const phase = document.createElement('small');
      phase.textContent = step.phase;
      const time = document.createElement('time');
      time.dateTime = 'PT' + step.seconds + 'S';
      time.textContent = fmtDur(step.seconds);

      const detail = document.createElement('div');
      detail.className = 'step-detail';
      const cueP = document.createElement('p');
      cueP.textContent = step.cue;
      detail.append(cueP);

      if (step.easy) {
        const easyP = document.createElement('p');
        easyP.className = 'meta-line';
        easyP.textContent = t().easyPrefix + step.easy;
        detail.append(easyP);
      }
      if (step.caution && isMandarin()) {
        const cautionP = document.createElement('p');
        cautionP.className = 'meta-line';
        cautionP.textContent = t().cautionPrefix + step.caution;
        detail.append(cautionP);
      }
      if (step.sources?.length) {
        const srcP = document.createElement('p');
        srcP.className = 'meta-line';
        srcP.textContent = t().sourcePrefix + formatSources(step.sources);
        detail.append(srcP);
      }
      if (moveMap[step.id] && steps.length > 1) {
        const soloBtn = document.createElement('button');
        soloBtn.type = 'button';
        soloBtn.className = 'mini-btn';
        soloBtn.textContent = t().soloThis;
        soloBtn.addEventListener('click', () => requestCourseSwitch(createSingleMoveCourse(step.id), 'steps'));
        detail.append(soloBtn);
      }

      summary.append(ordinal, title, phase, time);
      panel.append(summary, detail);
      row.append(panel);
      $('list').append(row);
      rows.push({ bar, fill, row, ordinal });
    }
    syncCourseSelectionUI();
  }

  function switchTab(name) {
    activeTab = name;
    for (const tabName of ['steps', 'courses', 'parts']) {
      const selected = tabName === name;
      $('tab-' + tabName).setAttribute('aria-selected', String(selected));
      $('panel-' + tabName).hidden = !selected;
    }
    syncCourseSelectionUI();
  }

  function buildZoneFilters() {
    const container = $('zone-filters');
    container.replaceChildren();
    const allZones = [
      { id: 'all', label: `${t().allZones} (${moves.length})` },
      ...bodyZones.map(z => ({ id: z.id, label: t().zones[z.id] || z.label })),
    ];
    for (const zone of allZones) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zone-btn';
      btn.dataset.zoneFilter = zone.id;
      btn.setAttribute('aria-pressed', String(activeZone === zone.id));
      btn.textContent = zone.label;
      btn.addEventListener('click', () => setZone(zone.id));
      container.append(btn);
    }
    // Also update SVG body map labels
    for (const spot of document.querySelectorAll('.zone-hotspot')) {
      const textNode = spot.querySelector('text');
      if (textNode && t().zones[spot.dataset.zone]) {
        textNode.textContent = t().zones[spot.dataset.zone];
      }
    }
  }

  function setZone(zoneId) {
    activeZone = activeZone === zoneId && zoneId !== 'all' ? 'all' : zoneId;
    for (const btn of document.querySelectorAll('[data-zone-filter]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.zoneFilter === activeZone));
    }
    for (const spot of document.querySelectorAll('.zone-hotspot')) {
      spot.setAttribute('aria-pressed', String(spot.dataset.zone === activeZone));
    }
    renderPartsList();
  }

  function updateCustomBar() {
    const bar = $('custom-bar');
    bar.hidden = customIds.length === 0;
    if (!customIds.length) return;
    const total = customIds.reduce((sum, id) => sum + (moveMap[id]?.seconds || 0), 0);
    put($('custom-summary'), t().customSelected(customIds.length, fmtDur(total)));
  }

  function toggleCustomMove(moveId) {
    const idx = customIds.indexOf(moveId);
    if (idx >= 0) {
      customIds.splice(idx, 1);
    } else {
      if (customIds.length >= 6) {
        report(t().customLimit);
        return;
      }
      customIds.push(moveId);
    }
    report('');
    updateCustomBar();
    renderPartsList();
  }

  function renderPartsList() {
    const list = $('parts-list');
    list.replaceChildren();
    const filtered = activeZone === 'all' ? moves : moves.filter(m => m.zone === activeZone);
    for (const rawMove of filtered) {
      const move = localizeStep(rawMove, currentLang);
      const li = document.createElement('li');
      li.className = 'part-card';
      const det = document.createElement('details');
      const sum = document.createElement('summary');

      const head = document.createElement('span');
      head.className = 'part-head';
      const title = document.createElement('strong');
      title.textContent = move.title;
      const parts = document.createElement('small');
      parts.textContent = isMandarin()
        ? `${move.parts.join(' · ')} ｜ ${move.category}`
        : `${move.phase} · ${move.category}`;
      head.append(title, parts);

      const time = document.createElement('span');
      time.className = 'part-time';
      time.textContent = fmtDur(move.seconds);
      sum.append(head, time);

      const preview = document.createElement('div');
      preview.className = 'part-preview';
      const cueP = document.createElement('p');
      cueP.textContent = move.cue;
      const easyP = document.createElement('p');
      easyP.textContent = t().easyPrefix + move.easy;
      const srcP = document.createElement('p');
      srcP.textContent = t().sourcePrefix + formatSources(move.sources);
      preview.append(cueP, easyP);
      if (isMandarin() && move.caution) {
        const cautionP = document.createElement('p');
        cautionP.textContent = t().cautionPrefix + move.caution;
        preview.append(cautionP);
      }
      preview.append(srcP);

      det.append(sum, preview);

      const actions = document.createElement('div');
      actions.className = 'part-actions';
      const runBtn = document.createElement('button');
      runBtn.type = 'button';
      runBtn.className = 'part-run';
      runBtn.textContent = t().runSolo;
      runBtn.addEventListener('click', () => requestCourseSwitch(createSingleMoveCourse(move.id), 'steps'));

      const added = customIds.includes(move.id);
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'part-add';
      addBtn.setAttribute('aria-pressed', String(added));
      addBtn.textContent = added ? t().addedCombo : t().addCombo;
      addBtn.addEventListener('click', () => toggleCustomMove(move.id));

      actions.append(runBtn, addBtn);
      li.append(det, actions);
      list.append(li);
    }
  }

  function buildSourcesDialog() {
    const list = $('sources-list');
    list.replaceChildren();
    for (const src of Object.values(moveSources)) {
      const li = document.createElement('li');
      const kind = document.createElement('span');
      kind.className = 'source-kind';
      kind.textContent = src.kind;
      const link = document.createElement('a');
      link.href = src.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = `${src.name} ↗`;
      const note = document.createTextNode(' — ' + src.note);
      li.append(kind, link, note);
      list.append(li);
    }
  }

  function applyStaticTranslations() {
    const u = t();
    document.documentElement.lang = langMeta().htmlLang;
    put($('app-title'), u.appTitle);
    put($('mute').querySelector('span'), pressed('mute') ? u.unmute : u.mute);
    $('info').setAttribute('aria-label', u.infoAria);
    put($('btn-breeze'), u.breezePrimary);
    put($('btn-random'), u.randomBreak);
    put($('jump-parts'), u.partsBtn);
    put($('left-label'), u.totalLeft);
    put($('look-away-hint'), u.lookAwayHint);
    put($('angle3d'), angle3dState === 'side' ? u.frontView : u.sideView);
    put($('reset').querySelector('span'), u.reset);
    put($('skip').querySelector('span'), u.skip);
    put($('stop').querySelector('span'), u.stop);
    put($('safety-1'), u.safety1);
    put($('safety-2'), u.safety2);
    put($('voice').querySelector('span'), u.voice);
    put($('music').querySelector('span'), u.music);
    put($('click').querySelector('span'), u.click);
    put($('bpm-label'), u.bpm);
    put($('volume-label'), u.volume);
    put($('mixer-hint'), u.mixerHint);
    put($('preview'), previewTimer ? u.stopPreview : u.preview);
    put($('save'), u.saveSound);
    put($('manual-label'), u.manualLabel);
    put($('tab-steps'), u.tabSteps);
    put($('tab-courses'), u.tabCourses);
    put($('tab-parts'), u.tabParts);
    put($('courses-intro'), u.coursesIntro);
    put($('parts-intro'), u.partsIntro);
    put($('custom-title'), u.customTitle);
    put($('custom-start'), u.customStart);
    put($('custom-clear'), u.customClear);
    put($('done-next'), u.doneNext);
    put($('done-work'), u.doneWork);
    put($('about'), u.aboutBtn);
    put($('close'), u.close);
    put($('switch-title'), u.switchTitle);
    put($('switch-cancel'), u.switchCancel);
    put($('switch-confirm'), u.switchConfirm);

    buildCourseDropdown();
    buildCourseCards();
    buildZoneFilters();
    updateCustomBar();
    renderPartsList();
    buildPlan();
    render();
  }

  function applyCourse(course, targetTab) {
    stopPreview();
    clearInterval(ticker);
    ticker = null;
    player.stop();
    activeCourse = course;
    elapsed = 0;
    anchor = 0;
    state = 'ready';
    report('');
    buildPlan();
    if (targetTab) switchTab(targetTab);
    render();
  }

  function requestCourseSwitch(course, targetTab = null) {
    if (course.id === activeCourse.id && state === 'ready' && elapsed === 0 && course.kind !== 'random') {
      if (targetTab) switchTab(targetTab);
      return;
    }
    if (state === 'playing' || state === 'paused' || state === 'waiting') {
      pause();
      pendingCourse = course;
      pendingTab = targetTab;
      const curTitle = localizeCourse(activeCourse, currentLang).title;
      const nextTitle = localizeCourse(course, currentLang).title;
      put($('switch-message'), t().switchMsg(curTitle, nextTitle));
      $('switch-dialog').showModal();
      return;
    }
    applyCourse(course, targetTab);
  }

  function showInstruction(text) {
    const cue = $('cue');
    if (cue.textContent === text) return;
    if (isMandarin()) {
      const parts = text.match(/[^，。]+[，。]?/g) || [text];
      cue.replaceChildren(...parts.map(part => {
        const span = document.createElement('span');
        span.textContent = part;
        return span;
      }));
    } else {
      cue.textContent = text;
    }
  }

  function render() {
    const u = t();
    const steps = currentSteps();
    const { index, step: rawStep, start, remaining, totalLeft, ease, done } = routinePosition(elapsed, steps);
    const step = localizeStep(rawStep, currentLang);
    const locCourse = localizeCourse(activeCourse, currentLang);
    const playing = state === 'playing';
    const waiting = state === 'waiting';
    const lookAway = Boolean(step.lookAway && !done);

    document.body.dataset.state = state;
    document.body.dataset.lookaway = String(lookAway);
    stage3d.setMove(step.id);
    stage3d.setState(state, ease);
    stage3d.setBpm(Number($('bpm').value));
    if (stage3d.supported && $('zoom3d')) {
      put($('zoom3d'), u.cameras[stage3d.getCameraKey()] || u.cameras.full);
    }

    put($('state'), playing && ease ? u.states.ease : playing && lookAway ? u.states.lookAway : u.states[state]);
    put($('phase'), step.phase);
    put($('number'), two(index + 1) + ' / ' + two(steps.length));
    put($('time'), formatCountdown(remaining));
    put($('left'), formatCountdown(totalLeft));
    $('look-away-hint').hidden = !lookAway;

    put($('name'), done ? u.doneTitle : step.title);
    const nextRaw = steps[index + 1];
    const nextTitle = nextRaw ? localizeStep(nextRaw, currentLang).title : '';
    put($('next'), done ? '' : waiting ? u.waitingNext :
      nextTitle ? u.nextPrefix + nextTitle : steps.length === 1 ? u.soloStep : u.lastStep);
    showInstruction(done ? u.doneCue : state === 'stopped' ? u.stoppedCue : ease ? u.easeCue : step.cue);

    const showBreath = !done && state !== 'stopped' && Boolean(step.breathGuide);
    $('breath-pacer').hidden = !showBreath;
    if (showBreath) {
      const { inhale, exhale } = step.breathGuide;
      const bpm = Number($('bpm').value) || 72;
      if (playing) {
        const stepElapsed = Math.max(0, elapsed - start);
        const totalBeats = inhale + exhale;
        const beatIndex = Math.floor(stepElapsed * (bpm / 60)) % totalBeats;
        const isInhale = beatIndex < inhale;
        const beatInPhase = isInhale ? beatIndex + 1 : (beatIndex - inhale) + 1;
        const phaseRatio = isInhale ? beatInPhase / inhale : 1 - (beatInPhase / exhale) * 0.45;
        $('breath-pacer').dataset.phase = isInhale ? 'inhale' : 'exhale';
        $('breath-orb').style.transform = `scale(${(0.7 + phaseRatio * 0.55).toFixed(2)})`;
        put($('breath-label'), isInhale ? u.breathIn(beatInPhase, inhale, bpm) : u.breathOut(beatInPhase, exhale));
      } else {
        $('breath-pacer').dataset.phase = 'inhale';
        $('breath-orb').style.transform = 'scale(0.95)';
        put($('breath-label'), u.breathIdle(inhale, exhale, bpm));
      }
    }

    const showEasy = !done && state !== 'stopped' && !ease && Boolean(step.easy);
    $('easy').hidden = !showEasy;
    if (showEasy) put($('easy'), u.easyPrefix + step.easy);

    $('done-card').hidden = !done;
    if (done) put($('done-hint'), locCourse.completionHint || u.doneCue);

    rows.forEach(({ bar, fill, row, ordinal }, i) => {
      const past = done || i < index;
      const current = !done && i === index;
      const style = past ? 'past' : current ? 'current' : '';
      if (row.className !== style) {
        row.className = style;
        bar.className = current ? 'now' : '';
        if (current) row.setAttribute('aria-current', 'step');
        else row.removeAttribute('aria-current');
        if (past) ordinal.innerHTML = '<svg aria-label="done" role="img"><use href="#i-check"/></svg>';
        else ordinal.textContent = two(i + 1);
      }
      const percent = past ? 100 : current ? 100 * (elapsed - start) / step.seconds : 0;
      fill.style.width = percent + '%';
    });

    $('start').querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
    put($('start').querySelector('span'), playing ? u.pause : done ? u.again
      : waiting ? u.startNext : elapsed ? u.resume : manual ? u.startFirst : u.start);
    $('reset').disabled = state === 'ready' && elapsed === 0;
    $('skip').disabled = done;
    $('stop').disabled = !playing && !waiting && !done && state !== 'paused';
    $('manual').disabled = waiting;
    $('preview').disabled = playing || pressed('mute');
    put($('mode'), manual ? u.modeManual : u.modeAuto);
  }

  function halt(nextState, cueKey) {
    clearInterval(ticker);
    ticker = null;
    state = nextState;
    const finalClip = cueKey ? activeCourse.voiceCues?.[cueKey] : undefined;
    player.stop(
      soundEnabled() && finalClip ? finalClip : undefined,
      undefined,
      currentLang
    );
    render();
  }

  function sync() {
    const now = performance.now();
    const result = advanceRoutine(anchor, (now - started) / 1000, !manual, currentSteps());
    elapsed = result.elapsed;
    return result.waiting;
  }

  function tick() {
    const steps = currentSteps();
    const was = routinePosition(elapsed, steps);
    const waiting = sync();
    const now = routinePosition(elapsed, steps);
    if (now.done) return halt('done', 'end');
    if (waiting) return halt('waiting', 'ready');
    if (was.index !== now.index || was.ease !== now.ease) speak();
    render();
  }

  function pause() {
    stopPreview();
    if (state !== 'playing') return player.stop();
    const waiting = sync();
    halt(routinePosition(elapsed, currentSteps()).done ? 'done' : waiting ? 'waiting' : 'paused');
  }

  // Top nav events: Language, Primary 20m Breeze, Dropdown, Random Break, Body Parts
  $('lang').addEventListener('change', () => {
    currentLang = $('lang').value;
    applyStaticTranslations();
  });
  $('btn-breeze').addEventListener('click', () => requestCourseSwitch(courseMap.breeze, 'steps'));
  $('course-select').addEventListener('change', () => {
    const id = $('course-select').value;
    if (id && courseMap[id]) {
      requestCourseSwitch(courseMap[id], 'steps');
    } else {
      syncCourseSelectionUI();
    }
  });
  $('btn-random').addEventListener('click', () => {
    requestCourseSwitch(createRandomCourse(), 'steps');
  });

  $('start').addEventListener('click', () => {
    if (state === 'playing') return pause();
    stopPreview();
    player.stop();
    report('');
    if (routinePosition(elapsed, currentSteps()).done) elapsed = 0;
    anchor = elapsed;
    started = performance.now();
    state = 'playing';
    ticker = setInterval(tick, 200);
    updateAudio(true);
    render();
  });

  $('reset').addEventListener('click', () => {
    stopPreview();
    elapsed = 0;
    anchor = 0;
    report('');
    halt('ready');
  });

  $('skip').addEventListener('click', () => {
    stopPreview();
    report('');
    const next = skipToNextStep(elapsed, currentSteps());
    elapsed = next.elapsed;
    anchor = elapsed;
    if (next.done) {
      halt('done');
      return;
    }
    if (state === 'playing') {
      if (manual) {
        halt('waiting', 'ready');
      } else {
        started = performance.now();
        speak();
        render();
      }
      return;
    }
    if (state === 'stopped') state = 'paused';
    render();
  });

  $('stop').addEventListener('click', () => {
    pause();
    if (state !== 'done') halt('stopped');
  });

  $('manual').addEventListener('change', () => {
    if (state === 'playing') {
      tick();
      anchor = elapsed;
      started = performance.now();
    }
    manual = $('manual').checked;
    render();
  });

  $('mute').addEventListener('click', () => {
    toggle('mute');
    const muted = pressed('mute');
    put($('mute').querySelector('span'), muted ? t().unmute : t().mute);
    $('mute').querySelector('use').setAttribute('href', muted ? '#i-sound' : '#i-quiet');
    for (const id of switches) $(id).disabled = muted;
    report('');
    updateAudio(!muted);
    render();
  });

  for (const id of switches) {
    $(id).addEventListener('click', () => {
      report('');
      toggle(id);
      if (state !== 'playing' && !previewTimer) player.stop();
      updateAudio(id === 'voice');
    });
  }

  function showValues() {
    for (const id of sliders) {
      put($(id).nextElementSibling, $(id).value + (id === 'bpm' ? ' BPM' : '%'));
    }
  }
  for (const id of sliders) {
    $(id).addEventListener('input', () => {
      report('');
      showValues();
      updateAudio();
      if (id === 'bpm') render();
    });
  }

  function stopPreview() {
    if (!previewTimer) return;
    clearTimeout(previewTimer);
    previewTimer = null;
    player.stop();
    put($('preview'), t().preview);
  }

  $('preview').addEventListener('click', () => {
    if (previewTimer) return stopPreview();
    if (!soundEnabled()) return report(t().needSound);
    report('');
    player.stop();
    previewTimer = setTimeout(stopPreview, 8000);
    put($('preview'), t().stopPreview);
    updateAudio(true);
  });

  $('tune').addEventListener('click', () => {
    const opening = $('mixer').hidden;
    $('mixer').hidden = !opening;
    $('tune').setAttribute('aria-expanded', String(opening));
    if (!opening) stopPreview();
    report('');
  });

  $('save').addEventListener('click', () => {
    stopPreview();
    try {
      localStorage.setItem(soundKey, JSON.stringify(settings()));
      report(t().savedSound);
    } catch {
      report(t().saveFailed);
    }
  });

  try {
    const saved = JSON.parse(localStorage.getItem(soundKey));
    for (const id of switches) if (typeof saved?.[id] === 'boolean') $(id).setAttribute('aria-pressed', String(saved[id]));
    for (const id of sliders) if (Number.isFinite(saved?.[id])) $(id).value = saved[id];
  } catch { /* Offline or privacy-restricted browser can still run. */ }

  for (const name of ['steps', 'courses', 'parts']) {
    $('tab-' + name).addEventListener('click', () => switchTab(name));
  }
  $('jump-parts').addEventListener('click', () => {
    $('plan').open = true;
    switchTab('parts');
    $('plan').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  $('done-next').addEventListener('click', () => {
    $('plan').open = true;
    switchTab('courses');
    $('plan').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  $('done-work').addEventListener('click', () => {
    stopPreview();
    elapsed = 0;
    anchor = 0;
    report('');
    halt('ready');
  });

  for (const spot of document.querySelectorAll('.zone-hotspot')) {
    spot.setAttribute('aria-pressed', 'false');
    spot.addEventListener('click', () => setZone(spot.dataset.zone));
    spot.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setZone(spot.dataset.zone);
      }
    });
  }

  $('custom-start').addEventListener('click', () => {
    if (!customIds.length) return;
    requestCourseSwitch(createCustomCourse(customIds), 'steps');
  });
  $('custom-clear').addEventListener('click', () => {
    customIds = [];
    updateCustomBar();
    renderPartsList();
  });

  $('switch-cancel').addEventListener('click', () => {
    pendingCourse = null;
    pendingTab = null;
    $('switch-dialog').close();
    syncCourseSelectionUI();
  });
  $('switch-confirm').addEventListener('click', () => {
    const target = pendingCourse;
    const tab = pendingTab;
    pendingCourse = null;
    pendingTab = null;
    $('switch-dialog').close();
    if (target) applyCourse(target, tab);
  });

  for (const id of ['about', 'info']) {
    $(id).addEventListener('click', () => {
      pause();
      $('details').showModal();
      $('details').scrollTop = 0;
    });
  }
  $('close').addEventListener('click', () => $('details').close());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  document.addEventListener('keydown', event => {
    if (event.code === 'Space' && event.target === document.body && !event.repeat &&
        !$('details').open && !$('switch-dialog').open) {
      event.preventDefault();
      $('start').click();
    }
  });

  const wide = matchMedia('(min-width: 800px)');
  $('plan').open = wide.matches;
  wide.addEventListener('change', event => { $('plan').open = event.matches; });

  buildSourcesDialog();
  showValues();
  applyStaticTranslations();

  if (location.protocol === 'http:' || location.protocol === 'https:') {
    const manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.href = './manifest.webmanifest';
    document.head.append(manifest);
    const onGitHubPages = /\.github\.io$/i.test(location.hostname);
    $('license').href = onGitHubPages ? './LICENSE' : './license.txt';
    if (onGitHubPages) {
      $('source').href = 'https://github.com/yaohjana/ChairBreak';
      $('source').target = '_blank';
      $('source').rel = 'noopener noreferrer';
      put($('source'), 'GitHub 原始碼');
    } else {
      $('source').href = './ChairBreak-v1.1.0-source.zip';
      $('source').download = 'ChairBreak-v1.1.0-source.zip';
      $('source').removeAttribute('target');
      put($('source'), '下載本版原始碼');
    }
    if ('serviceWorker' in navigator && isSecureContext) {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        report('未能啟用離線快取，請保持連線或直接開啟本機 index.html。');
      });
    }
  }
})();
