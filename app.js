/**
 * RespiZen PWA — Cardiac Coherence Engine, State Persistence, Wake Lock & UI Controller.
 */
(() => {
  const PRESETS = [
    { id: 'lower_bp', title: 'Tension & Détente', subtitle: '4s / 6s · Expiration longue pour baisser la tension', badge: '4 · 6', inhale: 4, hold: 0, exhale: 6 },
    { id: 'coherence_365', title: 'Équilibre 365', subtitle: '5s / 5s · Cohérence cardiaque classique (6/min)', badge: '5 · 5', inhale: 5, hold: 0, exhale: 5 },
    { id: 'deep_478', title: 'Calme Profond', subtitle: '4s / 7s / 8s · Apaisement profond du système nerveux', badge: '4 · 7 · 8', inhale: 4, hold: 7, exhale: 8 },
    { id: 'gentle_energy', title: 'Énergie Douce', subtitle: '6s / 4s · Vitalité calme et clarté mentale', badge: '6 · 4', inhale: 6, hold: 0, exhale: 4 },
    { id: 'custom', title: 'Personnalisé', subtitle: 'Choisissez votre propre rythme', badge: 'Libre', inhale: 5, hold: 0, exhale: 5 }
  ];

  const SOUNDS = [
    { id: 'tibetan_bell', title: 'Cloche Tibétaine', subtitle: 'Harmoniques chaudes et cristallines', emoji: '🔔' },
    { id: 'singing_bowl', title: 'Bol Chantant', subtitle: 'Résonance profonde et apaisante', emoji: '🥣' },
    { id: 'zen_chime', title: 'Carillon Zen', subtitle: 'Tintement doux et aérien', emoji: '✨' },
    { id: 'silent', title: 'Silencieux', subtitle: 'Guidage visuel uniquement', emoji: '🔇' }
  ];

  const ANIMATIONS = [
    { id: 'zen_bubble', title: 'Bulle Zen', subtitle: 'Perle lumineuse guidant la montée et la descente' },
    { id: 'sacred_lotus', title: 'Lotus Sacré', subtitle: 'Pétales translucides qui s’ouvrent au souffle' },
    { id: 'solar_halo', title: 'Halo Solaire', subtitle: 'Anneaux d’aurore concentriques et apaisants' }
  ];

  const DURATIONS = [3, 5, 10, 15, 20];

  const PHASES = {
    preparing: { title: 'Préparez-vous…', guidance: 'Relâchez les épaules' },
    inhale: { title: 'Inspirez', guidance: 'Doucement par le nez' },
    hold: { title: 'Retenez', guidance: 'En douceur, sans tension' },
    exhale: { title: 'Expirez', guidance: 'Lentement par la bouche' }
  };

  // MARK: - Persisted Preferences

  const STORAGE_KEY = 'respizen_pwa_prefs_v1';
  const HISTORY_KEY = 'respizen_pwa_history_v1';

  const defaultPrefs = {
    presetId: 'lower_bp',
    inhale: 4,
    hold: 0,
    exhale: 6,
    durationMin: 5,
    soundProfile: 'tibetan_bell',
    volume: 0.85,
    animationStyle: 'zen_bubble',
    colorTheme: 'ocean_calm'
  };

  let prefs = { ...defaultPrefs };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') prefs = { ...defaultPrefs, ...saved };
  } catch (_) {}

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function addHistoryRecord(durationSec, cycles) {
    const list = getHistory();
    list.unshift({ date: new Date().toISOString(), durationSec, cycles });
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 60)));
    } catch (_) {}
  }

  function getTodaySessionCount() {
    const today = new Date().toDateString();
    return getHistory().filter(r => new Date(r.date).toDateString() === today).length;
  }

  // MARK: - DOM Elements

  const bgCanvas = document.getElementById('bgCanvas');
  const fgCanvas = document.getElementById('fgCanvas');
  const homeCanvasSlot = document.getElementById('homeCanvasSlot');
  const sessionCanvasSlot = document.getElementById('sessionCanvasSlot');

  const homeView = document.getElementById('homeView');
  const sessionView = document.getElementById('sessionView');
  const completionView = document.getElementById('completionView');

  const settingsBackdrop = document.getElementById('settingsBackdrop');
  const prepCountdownEl = document.getElementById('prepCountdown');
  const sessionStatsRow = document.getElementById('sessionStatsRow');

  // Attach foreground canvas initially to Home
  homeCanvasSlot.appendChild(fgCanvas);
  const renderer = new window.ZenRenderer(bgCanvas, fgCanvas);

  // MARK: - Session State

  const session = {
    running: false,
    paused: false,
    phase: 'preparing',
    phaseElapsed: 0,
    totalElapsed: 0,
    completedCycles: 0,
    breathLevel: 0,
    lastFrameTime: 0,
    savedSoundBeforeMute: 'tibetan_bell'
  };

  let wakeLock = null;

  async function requestWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
    } catch (_) {}
  }

  function releaseWakeLock() {
    if (wakeLock) {
      wakeLock.release().catch(() => {});
      wakeLock = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && session.running && !session.paused) {
      requestWakeLock();
    }
  });

  // MARK: - Theme Application

  function applyThemeCSS() {
    const t = window.ZEN_THEMES[prefs.colorTheme] || window.ZEN_THEMES.ocean_calm;
    const root = document.documentElement;
    root.style.setProperty('--primary', `rgb(${t.primary.join(',')})`);
    root.style.setProperty('--secondary', `rgb(${t.secondary.join(',')})`);
    root.style.setProperty('--highlight', `rgb(${t.highlight.join(',')})`);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', t.bgTop);
  }

  // MARK: - UI Sync

  function formatSec(val) {
    return Number.isInteger(val) ? `${val}s` : `${val.toFixed(1)}s`;
  }

  function formatClock(sec) {
    const total = Math.max(0, Math.ceil(sec));
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function updateHomeUI() {
    applyThemeCSS();
    const preset = PRESETS.find(p => p.id === prefs.presetId) || PRESETS[0];
    const sound = SOUNDS.find(s => s.id === prefs.soundProfile) || SOUNDS[0];
    const anim = ANIMATIONS.find(a => a.id === prefs.animationStyle) || ANIMATIONS[0];

    document.getElementById('summaryPresetTitle').textContent = preset.title;
    document.getElementById('summaryDuration').textContent = `${prefs.durationMin} min`;
    const rhythmParts = [`↑ ${formatSec(prefs.inhale)}`];
    if (prefs.hold > 0) rhythmParts.push(`❚❚ ${formatSec(prefs.hold)}`);
    rhythmParts.push(`↓ ${formatSec(prefs.exhale)}`);
    document.getElementById('summaryRhythm').textContent = rhythmParts.join(' · ');
    document.getElementById('summarySound').textContent = `${sound.emoji} ${sound.title}`;
    document.getElementById('styleHintText').textContent = `Touchez l'animation pour changer de style (${anim.title})`;

    const count = getTodaySessionCount();
    const dots = document.querySelectorAll('#goalDots .dot');
    dots.forEach((dot, idx) => dot.classList.toggle('filled', idx < count));

    const msg =
      count === 0 ? '3 séances par jour pour apaiser la tension' :
      count === 1 ? '1/3 séance · Beau début de journée' :
      count === 2 ? '2/3 séances · Plus qu’une ce soir' :
      'Objectif du jour atteint · Bravo !';
    document.getElementById('goalEncouragement').textContent = msg;
  }

  function updateMuteIcon() {
    const isSilent = prefs.soundProfile === 'silent';
    document.getElementById('muteIconOn').classList.toggle('hidden', isSilent);
    document.getElementById('muteIconOff').classList.toggle('hidden', !isSilent);
  }

  function showScreen(target) {
    [homeView, sessionView, completionView].forEach(el => {
      el.classList.toggle('active', el === target);
    });
    if (target === sessionView) {
      sessionCanvasSlot.prepend(fgCanvas);
    } else if (target === homeView) {
      homeCanvasSlot.appendChild(fgCanvas);
    }
    requestAnimationFrame(() => renderer.resize());
  }

  // MARK: - Session Lifecycle

  function startSession() {
    window.zenAudio.unlock();
    window.zenAudio.setVolume(prefs.volume);
    requestWakeLock();

    const preset = PRESETS.find(p => p.id === prefs.presetId) || PRESETS[0];
    document.getElementById('sessionPresetName').textContent = preset.title;

    session.running = true;
    session.paused = false;
    session.phase = 'preparing';
    session.phaseElapsed = 0;
    session.totalElapsed = 0;
    session.completedCycles = 0;
    session.breathLevel = 0;
    session.lastFrameTime = performance.now();

    document.getElementById('pauseBtnIcon').textContent = '❚❚';
    document.getElementById('pauseBtnLabel').textContent = 'Pause';
    updateMuteIcon();
    updatePhaseText('preparing');
    prepCountdownEl.classList.remove('hidden');
    prepCountdownEl.textContent = '3';
    sessionStatsRow.classList.add('hidden');
    document.getElementById('sessionProgressBar').style.width = '0%';
    document.getElementById('sessionTimer').textContent = formatClock(prefs.durationMin * 60);

    showScreen(sessionView);
  }

  function enterPhase(newPhase) {
    session.phase = newPhase;
    session.phaseElapsed = 0;
    updatePhaseText(newPhase);

    if (newPhase === 'inhale') {
      prepCountdownEl.classList.add('hidden');
      sessionStatsRow.classList.remove('hidden');
      window.zenAudio.playInhale(prefs.soundProfile);
    } else if (newPhase === 'hold') {
      window.zenAudio.playHold(prefs.soundProfile);
    } else if (newPhase === 'exhale') {
      window.zenAudio.playExhale(prefs.soundProfile);
    }
  }

  function updatePhaseText(phaseKey) {
    const info = PHASES[phaseKey] || PHASES.preparing;
    document.getElementById('phaseTitle').textContent = info.title;
    document.getElementById('phaseGuidance').textContent = info.guidance;
  }

  function togglePause() {
    if (!session.running) return;
    session.paused = !session.paused;
    document.getElementById('pauseBtnIcon').textContent = session.paused ? '▶' : '❚❚';
    document.getElementById('pauseBtnLabel').textContent = session.paused ? 'Reprendre' : 'Pause';
    if (session.paused) {
      releaseWakeLock();
    } else {
      session.lastFrameTime = performance.now();
      requestWakeLock();
    }
  }

  function stopSession() {
    session.running = false;
    session.paused = false;
    window.zenAudio.stopAll();
    releaseWakeLock();
    updateHomeUI();
    showScreen(homeView);
  }

  function completeSession() {
    session.running = false;
    session.paused = false;
    releaseWakeLock();
    window.zenAudio.playComplete(prefs.soundProfile);

    addHistoryRecord(Math.round(session.totalElapsed), session.completedCycles);
    const todayCount = getTodaySessionCount();

    document.getElementById('compDuration').textContent = `${prefs.durationMin} min`;
    document.getElementById('compCycles').textContent = String(session.completedCycles);
    document.getElementById('compGoal').textContent = `${Math.min(todayCount, 3)}/3`;

    updateHomeUI();
    showScreen(completionView);
  }

  // MARK: - 60fps Main Animation & Timer Loop

  function frameLoop(nowMs) {
    const timeSec = nowMs / 1000;

    if (session.running && !session.paused) {
      const dt = Math.min(0.1, (nowMs - session.lastFrameTime) / 1000);
      session.lastFrameTime = nowMs;
      session.phaseElapsed += dt;

      const totalGoal = prefs.durationMin * 60;

      if (session.phase === 'preparing') {
        const rem = Math.max(0, 3.0 - session.phaseElapsed);
        prepCountdownEl.textContent = String(Math.max(1, Math.ceil(rem)));
        session.breathLevel = 0;
        if (session.phaseElapsed >= 3.0) {
          enterPhase('inhale');
        }
      } else if (session.phase === 'inhale') {
        session.totalElapsed += dt;
        const p = Math.min(1, session.phaseElapsed / Math.max(0.5, prefs.inhale));
        session.breathLevel = 0.5 - 0.5 * Math.cos(Math.PI * p);
        document.getElementById('phaseSeconds').textContent = `${Math.max(1, Math.ceil(prefs.inhale - session.phaseElapsed))} s`;
        if (session.phaseElapsed >= prefs.inhale) {
          enterPhase(prefs.hold > 0.1 ? 'hold' : 'exhale');
        }
      } else if (session.phase === 'hold') {
        session.totalElapsed += dt;
        session.breathLevel = 1.0;
        document.getElementById('phaseSeconds').textContent = `${Math.max(1, Math.ceil(prefs.hold - session.phaseElapsed))} s`;
        if (session.phaseElapsed >= prefs.hold) {
          enterPhase('exhale');
        }
      } else if (session.phase === 'exhale') {
        session.totalElapsed += dt;
        const p = Math.min(1, session.phaseElapsed / Math.max(0.5, prefs.exhale));
        session.breathLevel = 0.5 + 0.5 * Math.cos(Math.PI * p);
        document.getElementById('phaseSeconds').textContent = `${Math.max(1, Math.ceil(prefs.exhale - session.phaseElapsed))} s`;
        if (session.phaseElapsed >= prefs.exhale) {
          session.completedCycles += 1;
          document.getElementById('cycleCounter').textContent = `${session.completedCycles} cycles`;
          if (session.totalElapsed >= totalGoal) {
            completeSession();
          } else {
            enterPhase('inhale');
          }
        }
      }

      if (session.running && session.phase !== 'preparing') {
        const remaining = Math.max(0, totalGoal - session.totalElapsed);
        document.getElementById('sessionTimer').textContent = formatClock(remaining);
        const pct = Math.min(100, (session.totalElapsed / totalGoal) * 100);
        document.getElementById('sessionProgressBar').style.width = `${pct.toFixed(2)}%`;
      }
    }

    const displayBreath = session.running
      ? session.breathLevel
      : 0.5 + 0.5 * Math.sin(timeSec * 0.65);

    renderer.render(timeSec, displayBreath, prefs.colorTheme, prefs.animationStyle);
    requestAnimationFrame(frameLoop);
  }

  // MARK: - Settings Sheet Builder

  function renderSettingsUI() {
    // Presets
    const presetList = document.getElementById('presetList');
    presetList.innerHTML = '';
    for (const p of PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `option-item ${prefs.presetId === p.id ? 'selected' : ''}`;
      btn.innerHTML = `
        <div class="option-main">
          <span class="option-title">${p.title}</span>
          <span class="option-sub">${p.subtitle}</span>
        </div>
        <span class="option-badge">${p.badge}</span>
      `;
      btn.addEventListener('click', () => {
        prefs.presetId = p.id;
        if (p.id !== 'custom') {
          prefs.inhale = p.inhale;
          prefs.hold = p.hold;
          prefs.exhale = p.exhale;
        }
        savePrefs();
        renderSettingsUI();
        updateHomeUI();
      });
      presetList.appendChild(btn);
    }

    // Custom Sliders visibility
    const customBox = document.getElementById('customRhythmGroup');
    customBox.classList.toggle('hidden', prefs.presetId !== 'custom');
    document.getElementById('inhaleSlider').value = prefs.inhale;
    document.getElementById('holdSlider').value = prefs.hold;
    document.getElementById('exhaleSlider').value = prefs.exhale;
    document.getElementById('inhaleVal').textContent = `${prefs.inhale.toFixed(1)} s`;
    document.getElementById('holdVal').textContent = prefs.hold === 0 ? 'Aucune' : `${prefs.hold.toFixed(1)} s`;
    document.getElementById('exhaleVal').textContent = `${prefs.exhale.toFixed(1)} s`;

    // Duration Segmented Control
    const durSeg = document.getElementById('durationSegment');
    durSeg.innerHTML = '';
    for (const min of DURATIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `seg-btn ${prefs.durationMin === min ? 'selected' : ''}`;
      btn.textContent = `${min} min`;
      btn.addEventListener('click', () => {
        prefs.durationMin = min;
        savePrefs();
        renderSettingsUI();
        updateHomeUI();
      });
      durSeg.appendChild(btn);
    }

    // Sounds
    const soundList = document.getElementById('soundList');
    soundList.innerHTML = '';
    for (const s of SOUNDS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `option-item ${prefs.soundProfile === s.id ? 'selected' : ''}`;
      btn.innerHTML = `
        <div class="option-main">
          <span class="option-title">${s.emoji} ${s.title}</span>
          <span class="option-sub">${s.subtitle}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        prefs.soundProfile = s.id;
        savePrefs();
        renderSettingsUI();
        updateHomeUI();
        if (s.id !== 'silent') {
          window.zenAudio.setVolume(prefs.volume);
          window.zenAudio.playInhale(s.id);
        }
      });
      soundList.appendChild(btn);
    }

    document.getElementById('volumeControlBox').classList.toggle('hidden', prefs.soundProfile === 'silent');
    document.getElementById('volumeSlider').value = prefs.volume;
    document.getElementById('volumeVal').textContent = `${Math.round(prefs.volume * 100)} %`;

    // Animations
    const animList = document.getElementById('animationList');
    animList.innerHTML = '';
    for (const a of ANIMATIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `option-item ${prefs.animationStyle === a.id ? 'selected' : ''}`;
      btn.innerHTML = `
        <div class="option-main">
          <span class="option-title">${a.title}</span>
          <span class="option-sub">${a.subtitle}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        prefs.animationStyle = a.id;
        savePrefs();
        renderSettingsUI();
        updateHomeUI();
      });
      animList.appendChild(btn);
    }

    // Themes
    const themeGrid = document.getElementById('themeGrid');
    themeGrid.innerHTML = '';
    for (const [key, t] of Object.entries(window.ZEN_THEMES)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-swatch ${prefs.colorTheme === key ? 'selected' : ''}`;
      btn.innerHTML = `
        <span class="swatch-dot" style="background: linear-gradient(135deg, rgb(${t.highlight.join(',')}), rgb(${t.primary.join(',')}), rgb(${t.secondary.join(',')}))"></span>
        <span>${t.name}</span>
      `;
      btn.addEventListener('click', () => {
        prefs.colorTheme = key;
        savePrefs();
        renderSettingsUI();
        updateHomeUI();
      });
      themeGrid.appendChild(btn);
    }
  }

  // MARK: - Event Listeners

  document.getElementById('startBtn').addEventListener('click', startSession);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  document.getElementById('stopBtn').addEventListener('click', stopSession);
  document.getElementById('closeSessionBtn').addEventListener('click', stopSession);
  document.getElementById('backHomeBtn').addEventListener('click', () => showScreen(homeView));

  document.getElementById('muteBtn').addEventListener('click', () => {
    if (prefs.soundProfile === 'silent') {
      prefs.soundProfile = session.savedSoundBeforeMute === 'silent' ? 'tibetan_bell' : session.savedSoundBeforeMute;
    } else {
      session.savedSoundBeforeMute = prefs.soundProfile;
      prefs.soundProfile = 'silent';
      window.zenAudio.stopAll();
    }
    savePrefs();
    updateMuteIcon();
  });

  // Tap preview animation on Home to cycle animation style
  homeCanvasSlot.addEventListener('click', () => {
    if (session.running) return;
    const idx = ANIMATIONS.findIndex(a => a.id === prefs.animationStyle);
    prefs.animationStyle = ANIMATIONS[(idx + 1) % ANIMATIONS.length].id;
    savePrefs();
    updateHomeUI();
  });

  function openSettings() {
    renderSettingsUI();
    settingsBackdrop.classList.remove('hidden');
  }

  function closeSettings() {
    settingsBackdrop.classList.add('hidden');
  }

  document.getElementById('openSettingsBtn').addEventListener('click', openSettings);
  document.getElementById('configCardBtn').addEventListener('click', openSettings);
  document.getElementById('closeSettingsBtn').addEventListener('click', closeSettings);
  settingsBackdrop.addEventListener('click', (e) => {
    if (e.target === settingsBackdrop) closeSettings();
  });

  document.getElementById('inhaleSlider').addEventListener('input', (e) => {
    prefs.inhale = parseFloat(e.target.value);
    document.getElementById('inhaleVal').textContent = `${prefs.inhale.toFixed(1)} s`;
    savePrefs();
    updateHomeUI();
  });

  document.getElementById('holdSlider').addEventListener('input', (e) => {
    prefs.hold = parseFloat(e.target.value);
    document.getElementById('holdVal').textContent = prefs.hold === 0 ? 'Aucune' : `${prefs.hold.toFixed(1)} s`;
    savePrefs();
    updateHomeUI();
  });

  document.getElementById('exhaleSlider').addEventListener('input', (e) => {
    prefs.exhale = parseFloat(e.target.value);
    document.getElementById('exhaleVal').textContent = `${prefs.exhale.toFixed(1)} s`;
    savePrefs();
    updateHomeUI();
  });

  document.getElementById('volumeSlider').addEventListener('input', (e) => {
    prefs.volume = parseFloat(e.target.value);
    document.getElementById('volumeVal').textContent = `${Math.round(prefs.volume * 100)} %`;
    window.zenAudio.setVolume(prefs.volume);
    savePrefs();
  });

  document.getElementById('previewSoundBtn').addEventListener('click', () => {
    window.zenAudio.setVolume(prefs.volume);
    window.zenAudio.playInhale(prefs.soundProfile);
  });

  // Show iOS install hint only when not already in standalone PWA mode
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const installHint = document.getElementById('installHint');
  if (!isStandalone && !localStorage.getItem('respizen_hide_install_hint')) {
    installHint.classList.remove('hidden');
  }
  document.getElementById('dismissInstallHint').addEventListener('click', () => {
    installHint.classList.add('hidden');
    localStorage.setItem('respizen_hide_install_hint', '1');
  });

  // Register Service Worker for 100% offline support
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Boot
  window.zenAudio.setVolume(prefs.volume);
  updateHomeUI();
  requestAnimationFrame(frameLoop);
})();
