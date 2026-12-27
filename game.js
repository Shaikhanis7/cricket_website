(() => {
  'use strict';

  // ---------- DOM References ----------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');

  // Cross-browser roundRect polyfill (prevents blank canvas on older mobile WebViews/Safari)
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const radius = Math.max(0, Math.min(Array.isArray(r) ? r[0] : (r || 0), Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + radius, y);
      this.lineTo(x + w - radius, y);
      this.quadraticCurveTo(x + w, y, x + w, y + radius);
      this.lineTo(x + w, y + h - radius);
      this.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      this.lineTo(x + radius, y + h);
      this.quadraticCurveTo(x, y + h, x, y + h - radius);
      this.lineTo(x, y + radius);
      this.quadraticCurveTo(x, y, x + radius, y);
      this.closePath();
      return this;
    };
  }

  const hud = document.getElementById('hud');
  const roleBadge = document.getElementById('roleBadge');
  const scoreValue = document.getElementById('scoreValue');
  const oversValue = document.getElementById('oversValue');
  const targetLabel = document.getElementById('targetLabel');
  const bestValue = document.getElementById('bestValue');
  const modeValue = document.getElementById('modeValue');
  const deliveryTracker = document.getElementById('deliveryTracker');

  const ballInfo = document.getElementById('ballInfo');
  const ballTypeLabel = document.getElementById('ballTypeLabel');
  const ballSpeedLabel = document.getElementById('ballSpeedLabel');

  const powerToggleWrap = document.getElementById('powerToggleWrap');
  const loftToggleBtn = document.getElementById('loftToggleBtn');

  const bowlMeterWrap = document.getElementById('bowlMeterWrap');
  const bowlNeedle = document.getElementById('bowlNeedle');
  const bowlAimHint = document.getElementById('bowlAimHint');
  const bowlActionBtn = document.getElementById('bowlActionBtn');

  const callBanner = document.getElementById('callBanner');
  const callMain = document.getElementById('callMain');
  const callSub = document.getElementById('callSub');

  const shotControls = document.getElementById('shotControls');
  const shotButtons = Array.from(document.querySelectorAll('.shot-btn'));
  const deliveryControls = document.getElementById('deliveryControls');
  const delButtons = Array.from(document.querySelectorAll('.del-btn'));

  const startOverlay = document.getElementById('startOverlay');
  const roleButtons = Array.from(document.querySelectorAll('.role-btn'));
  const chaseBar = document.getElementById('chaseBar');
  const tossOverlay = document.getElementById('tossOverlay');
  const tossCoin = document.getElementById('tossCoin');
  const coinFaceText = document.getElementById('coinFaceText');
  const tossHeading = document.getElementById('tossHeading');
  const tossSub = document.getElementById('tossSub');
  const tossCallBtns = document.getElementById('tossCallBtns');
  const headsBtn = document.getElementById('headsBtn');
  const tailsBtn = document.getElementById('tailsBtn');
  const tossChoiceBtns = document.getElementById('tossChoiceBtns');
  const chooseBatBtn = document.getElementById('chooseBatBtn');
  const chooseBowlBtn = document.getElementById('chooseBowlBtn');
  const tossStartBtn = document.getElementById('tossStartBtn');

  const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
  const playBtn = document.getElementById('playBtn');

  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const summaryTag = document.getElementById('summaryTag');
  const finalScore = document.getElementById('finalScore');
  const finalMeta = document.getElementById('finalMeta');
  const stat1Label = document.getElementById('stat1Label');
  const stat2Label = document.getElementById('stat2Label');
  const stat3Label = document.getElementById('stat3Label');
  const summaryBest = document.getElementById('summaryBest');
  const summaryFours = document.getElementById('summaryFours');
  const summarySixes = document.getElementById('summarySixes');
  const nextInningsBtn = document.getElementById('nextInningsBtn');
  const playAgainBtn = document.getElementById('playAgainBtn');
  const menuBtn = document.getElementById('menuBtn');

  const muteBtn = document.getElementById('muteBtn');
  const soundOnIcon = document.getElementById('soundOnIcon');
  const soundOffIcon = document.getElementById('soundOffIcon');
  const switchRoleBtn = document.getElementById('switchRoleBtn');
  const restartBtn = document.getElementById('restartBtn');

  const bowlGoodZone = document.getElementById('bowlGoodZone');
  const bowlPerfectLine = document.getElementById('bowlPerfectLine');
  const diffButtons = Array.from(document.querySelectorAll('.diff-btn'));

  // ---------- Game Config ----------
  const MODES = {
    one: { label: '1 OVER', maxBalls: 6, maxWickets: 2 },
    blitz: { label: '2 OVERS', maxBalls: 12, maxWickets: 3 },
    classic: { label: '5 OVERS', maxBalls: 30, maxWickets: 5 },
  };

  // WCC / Real Cricket-style Difficulty Scaling
  const DIFFICULTY = {
    easy: {
      label: 'EASY',
      perfectWidth: 14, // % of meter width
      goodWidth: 38,
      needleSpeed: 112,
      batTimingMult: 1.0,
      batEdgeCaughtChance: 0.24,
      batLoftMistimeCatch: 0.22,
      aiSpeedBonus: 0,
      aiSwingMult: 0.9,
      aiToughProb: 0.35,
      aiMissBase: 0.24,
      aiQBoost: -0.06,
      aiAggroBoost: 0.05,
    },
    medium: {
      label: 'MEDIUM',
      perfectWidth: 9, // tight WCC-style green line!
      goodWidth: 28,
      needleSpeed: 152,
      batTimingMult: 0.68,
      batEdgeCaughtChance: 0.42,
      batLoftMistimeCatch: 0.44,
      aiSpeedBonus: 6,
      aiSwingMult: 1.25,
      aiToughProb: 0.68,
      aiMissBase: 0.12,
      aiQBoost: 0.18,
      aiAggroBoost: 0.24,
    },
    hard: {
      label: 'HARD',
      perfectWidth: 5.5, // razor-thin RC Pro perfect line!
      goodWidth: 20,
      needleSpeed: 198,
      batTimingMult: 0.46,
      batEdgeCaughtChance: 0.62,
      batLoftMistimeCatch: 0.65,
      aiSpeedBonus: 12,
      aiSwingMult: 1.55,
      aiToughProb: 0.88,
      aiMissBase: 0.04,
      aiQBoost: 0.36,
      aiAggroBoost: 0.38,
    },
  };

  let selectedDiff = 'medium';

  function applyDifficultyMeter() {
    const d = DIFFICULTY[selectedDiff] || DIFFICULTY.medium;
    if (bowlPerfectLine) bowlPerfectLine.style.width = `${d.perfectWidth}%`;
    if (bowlGoodZone) bowlGoodZone.style.width = `${d.goodWidth}%`;
    bowlAim.needleSpeed = d.needleSpeed;
  }

  // World constants in meters (+X off-side/right, +Y up, +Z down pitch toward bowler)
  const PITCH_LEN = 20.12;
  const PITCH_HALF_W = 1.68;
  const BOUNDARY_R = 54;
  const INNER_CIRCLE_R = 25;

  // 9 Authentic Deliveries
  const DELIVERIES = [
    { name: 'FAST SEAM', length: 'good', speedMin: 134, speedMax: 148, swing: 0.35, turn: 0, bounceZ: 6.2, bounceMult: 0.56, color: '#facc15' },
    { name: 'OUTSWINGER', length: 'full', speedMin: 128, speedMax: 140, swing: 1.75, turn: 0.25, bounceZ: 5.0, bounceMult: 0.52, color: '#fb923c' },
    { name: 'INSWINGER', length: 'full', speedMin: 128, speedMax: 140, swing: -1.75, turn: -0.25, bounceZ: 5.2, bounceMult: 0.52, color: '#38bdf8' },
    { name: 'YORKER', length: 'yorker', speedMin: 139, speedMax: 151, swing: 0.25, turn: 0, bounceZ: 1.6, bounceMult: 0.34, color: '#f87171' },
    { name: 'BOUNCER', length: 'short', speedMin: 136, speedMax: 147, swing: 0.15, turn: 0, bounceZ: 10.6, bounceMult: 0.72, color: '#ef4444' },
    { name: 'OFF-SPIN', length: 'good', speedMin: 86, speedMax: 98, swing: 0.1, turn: -2.25, bounceZ: 5.8, bounceMult: 0.58, color: '#a3e635' },
    { name: 'LEG-SPIN', length: 'good', speedMin: 84, speedMax: 96, swing: -0.1, turn: 2.25, bounceZ: 6.1, bounceMult: 0.62, color: '#2dd4bf' },
    { name: 'GOOGLY', length: 'full', speedMin: 88, speedMax: 99, swing: 0.15, turn: -2.45, bounceZ: 5.4, bounceMult: 0.6, color: '#c084fc' },
    { name: 'SLOW CUTTER', length: 'good', speedMin: 104, speedMax: 118, swing: 0.2, turn: -1.15, bounceZ: 7.4, bounceMult: 0.44, color: '#f472b6' },
  ];

  // 14 Authentic Cricket Shots
  const SHOTS = {
    straight:   { name: 'STRAIGHT DRIVE', short: 'STRAIGHT',  azDeg: 0,    azSpread: 12, elev: 0.26, loftElev: 0.72, power: 1.02, timingWin: 0.145, idealLengths: ['full', 'good'], shiftX: 0,     color: '#facc15' },
    cover:      { name: 'COVER DRIVE',    short: 'COVER',     azDeg: 46,   azSpread: 14, elev: 0.24, loftElev: 0.68, power: 1.06, timingWin: 0.14,  idealLengths: ['full', 'good'], shiftX: 0.24,  color: '#60a5fa' },
    ondrive:    { name: 'ON DRIVE',       short: 'ON DRIVE',  azDeg: -38,  azSpread: 14, elev: 0.25, loftElev: 0.69, power: 1.03, timingWin: 0.14,  idealLengths: ['full', 'good'], shiftX: -0.22, color: '#4ade80' },
    flick:      { name: 'WRIST FLICK',    short: 'FLICK',     azDeg: -66,  azSpread: 14, elev: 0.30, loftElev: 0.70, power: 0.98, timingWin: 0.15,  idealLengths: ['full', 'yorker', 'good'], shiftX: -0.18, color: '#86efac' },
    pull:       { name: 'PULL SHOT',      short: 'PULL',      azDeg: -84,  azSpread: 16, elev: 0.56, loftElev: 0.84, power: 1.14, timingWin: 0.145, idealLengths: ['short', 'good'], shiftX: -0.28, color: '#fb923c' },
    hook:       { name: 'HOOK SHOT',      short: 'HOOK',      azDeg: -112, azSpread: 18, elev: 0.78, loftElev: 0.92, power: 1.18, timingWin: 0.135, idealLengths: ['short'], shiftX: -0.24, color: '#f97316' },
    cut:        { name: 'SQUARE CUT',     short: 'CUT',       azDeg: 86,   azSpread: 15, elev: 0.28, loftElev: 0.64, power: 1.04, timingWin: 0.14,  idealLengths: ['short', 'good'], shiftX: 0.28,  color: '#38bdf8' },
    latecut:    { name: 'LATE CUT',       short: 'LATE CUT',  azDeg: 122,  azSpread: 16, elev: 0.22, loftElev: 0.54, power: 0.92, timingWin: 0.145, idealLengths: ['short', 'good'], shiftX: 0.26,  color: '#7dd3fc' },
    sweep:      { name: 'SWEEP SHOT',     short: 'SWEEP',     azDeg: -102, azSpread: 16, elev: 0.34, loftElev: 0.72, power: 0.98, timingWin: 0.15,  idealLengths: ['full', 'yorker', 'good'], shiftX: -0.26, color: '#a3e635' },
    reverse:    { name: 'REVERSE SWEEP',  short: 'REVERSE',   azDeg: 102,  azSpread: 18, elev: 0.42, loftElev: 0.76, power: 1.02, timingWin: 0.13,  idealLengths: ['full', 'good'], shiftX: 0.22,  color: '#c084fc' },
    helicopter: { name: 'HELICOPTER',     short: 'HELI',      azDeg: -42,  azSpread: 16, elev: 0.84, loftElev: 0.94, power: 1.26, timingWin: 0.13,  idealLengths: ['yorker', 'full'], shiftX: -0.14, color: '#f59e0b' },
    slog:       { name: 'POWER SLOG',     short: 'SLOG',      azDeg: -22,  azSpread: 22, elev: 0.76, loftElev: 0.92, power: 1.28, timingWin: 0.125, idealLengths: ['full', 'good'], shiftX: -0.16, color: '#fb7185' },
    scoop:      { name: 'DILSCOOP',       short: 'SCOOP',     azDeg: -152, azSpread: 18, elev: 0.98, loftElev: 1.05, power: 0.94, timingWin: 0.14,  idealLengths: ['full', 'yorker', 'good'], shiftX: -0.12, color: '#2dd4bf' },
    defend:     { name: 'SOLID BLOCK',    short: 'DEFEND',    azDeg: 8,    azSpread: 22, elev: 0.08, loftElev: 0.14, power: 0.22, timingWin: 0.22,  idealLengths: ['yorker', 'full', 'good', 'short'], shiftX: 0.04, color: '#cbd5e1' },
  };

  // ---------- Audio Synthesizer ----------
  let audioCtx = null;
  let muted = false;

  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.14, freqEnd = null) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playNoise(duration, volume = 0.16, filterFreq = 1200) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const bufferSize = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.1, now);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    source.start(now);
  }

  function sfxBounce() {
    playTone(135, 0.08, 'triangle', 0.14, 60);
    playNoise(0.05, 0.06, 700);
  }

  function sfxBatHit(quality, isDefend = false) {
    if (isDefend) {
      playTone(190, 0.06, 'triangle', 0.12, 95);
      playNoise(0.04, 0.06, 600);
      return;
    }
    if (quality === 'perfect') {
      playTone(465, 0.09, 'triangle', 0.24, 150);
      playTone(990, 0.05, 'square', 0.11, 280);
      playNoise(0.09, 0.24, 1900);
    } else if (quality === 'good') {
      playTone(345, 0.08, 'triangle', 0.18, 120);
      playNoise(0.07, 0.15, 1300);
    } else {
      playTone(215, 0.06, 'sine', 0.1, 85);
      playNoise(0.05, 0.08, 900);
    }
  }

  function sfxSwing() { playNoise(0.09, 0.07, 520); }

  function sfxWicket() {
    playTone(540, 0.14, 'square', 0.16, 180);
    setTimeout(() => playTone(680, 0.12, 'triangle', 0.14, 210), 45);
    setTimeout(() => playTone(410, 0.18, 'square', 0.11, 130), 95);
    playNoise(0.18, 0.2, 1600);
  }

  function sfxCrowd(big) {
    playNoise(big ? 1.0 : 0.45, big ? 0.17 : 0.09, big ? 980 : 760);
    if (big) {
      setTimeout(() => playTone(523, 0.16, 'triangle', 0.08), 80);
      setTimeout(() => playTone(659, 0.18, 'triangle', 0.08), 180);
      setTimeout(() => playTone(784, 0.28, 'triangle', 0.09), 280);
    }
  }

  // ---------- Storage ----------
  function getBest(key) {
    try { return Number(localStorage.getItem(`crease_master_best_${key}`) || 0); }
    catch { return 0; }
  }
  function setBest(key, val) {
    try { localStorage.setItem(`crease_master_best_${key}`, String(val)); }
    catch { /* ignore */ }
  }

  // ---------- State ----------
  let width = 0, height = 0, dpr = 1;
  let selectedRole = 'bat'; // bat | bowl | match
  let selectedMode = 'blitz';
  let activeRole = 'bat'; // current innings: 'bat' or 'bowl'
  let inningsNum = 1;
  let firstInningsScore = null;
  let matchTarget = null;
  let screen = 'menu'; // menu | playing | gameover

  let score = 0;
  let wickets = 0;
  let ballsFaced = 0;
  let fours = 0;
  let sixes = 0;
  let dotsBowled = 0;
  let overHistory = [];
  let wagonWheel = [];

  // Phase:
  // Batting: runup -> bowling -> flight -> result
  // Bowling: aim -> meter -> runup -> bowling -> flight -> result
  let phase = 'runup';
  let phaseTimer = 0;
  let selectedDelIdx = 0;
  let currentDelivery = DELIVERIES[0];
  let currentSpeedKmh = 138;
  let bowlAccuracy = 0.85; // 0..1 from release meter

  // Interactive bowling aim & speed needle
  const bowlAim = {
    x: 0.0,
    z: 5.8,
    needlePos: 0, // 0..100
    needleDir: 1,
    needleSpeed: 118,
  };

  // Procedural sky stars & clouds
  const stars = Array.from({ length: 42 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.34,
    r: 0.7 + Math.random() * 1.4,
    twinkle: Math.random() * Math.PI * 2,
  }));
  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: i * 0.22 - 0.1,
    y: 0.08 + (i % 3) * 0.055,
    w: 0.18 + (i % 2) * 0.09,
    h: 0.028 + (i % 3) * 0.01,
    spd: 0.004 + (i % 3) * 0.002,
  }));
  const crowdDots = Array.from({ length: 240 }, (_, i) => {
    const colors = ['#f8fafc', '#facc15', '#38bdf8', '#fb7185', '#4ade80', '#e2e8f0', '#fb923c'];
    return {
      seg: i % 32,
      u: (i * 0.37) % 1,
      v: (i * 0.61) % 1,
      color: colors[i % colors.length],
    };
  });
  let crowdExcite = 0;

  // 3D Camera
  const cam = { x: 0, y: 3.1, z: -6.2, tx: 0, ty: 1.0, tz: 12.0, fov: 540 };

  // Ball
  const ball = {
    x: 0, y: 2.0, z: PITCH_LEN,
    vx: 0, vy: 0, vz: 0,
    bounced: false, bounceX: 0, bounceZ: 6.0,
    seamAngle: 0, trail: [],
    hitIsSix: false, hitIsFour: false, hitCaught: false, hitOutcome: 0, hitTimer: 0,
    aiChecked: false,
  };

  // Batter
  const batter = {
    swinging: false, swingTime: 0, swingDuration: 0.32,
    shotKey: 'straight', loft: false, hasHitThisBall: false,
    shiftX: 0, targetShiftX: 0,
  };

  // Stumps + Zinger LED glow timer
  const stumps = { broken: false, pieces: [], zingerTimer: 0 };

  const bowler = { runProgress: 0, z: PITCH_LEN + 4.5, armAngle: 0 };

  // Fielders
  const fielders = [
    { x: -34, z: 24, homeX: -34, homeZ: 24 },
    { x: -19, z: 18, homeX: -19, homeZ: 18 },
    { x: -24, z: 42, homeX: -24, homeZ: 42 },
    { x: 24, z: 42, homeX: 24, homeZ: 42 },
    { x: 21, z: 20, homeX: 21, homeZ: 20 },
    { x: 35, z: 14, homeX: 35, homeZ: 14 },
    { x: 31, z: -16, homeX: 31, homeZ: -16 },
    { x: -26, z: -18, homeX: -26, homeZ: -18 },
  ];

  // FX
  let particles = [];
  let shakeTime = 0, shakeMag = 0;
  let callHideTimer = 0;
  let flashAlpha = 0, flashColor = '#f0b429';
  let loftHeld = false, loftToggleActive = false;

  // Swipe Tracking
  const swipe = {
    active: false, pointerId: null,
    startX: 0, startY: 0, currX: 0, currY: 0,
    previewShot: null,
  };

  // ---------- Resize ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cam.fov = Math.min(width, height) * 0.88;
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- True 3D Projection with Near-Plane Clipping ----------
  function getCameraBasis() {
    let fx = cam.tx - cam.x, fy = cam.ty - cam.y, fz = cam.tz - cam.z;
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, ry = 0, rz = fx;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;
    return { fx, fy, fz, rx, ry, rz, ux, uy, uz };
  }

  let basis = getCameraBasis();
  const NEAR_Z = 0.25;

  function worldToCam(wx, wy, wz) {
    const dx = wx - cam.x, dy = wy - cam.y, dz = wz - cam.z;
    return {
      x: dx * basis.rx + dy * basis.ry + dz * basis.rz,
      y: dx * basis.ux + dy * basis.uy + dz * basis.uz,
      z: dx * basis.fx + dy * basis.fy + dz * basis.fz,
    };
  }

  function camToScreen(c) {
    const scale = cam.fov / Math.max(NEAR_Z, c.z);
    return { x: width * 0.5 + c.x * scale, y: height * 0.5 - c.y * scale, scale, depth: c.z };
  }

  function project3D(wx, wy, wz) {
    const c = worldToCam(wx, wy, wz);
    if (c.z <= NEAR_Z) return null;
    return camToScreen(c);
  }

  function clipPolyNear(camPts) {
    const out = [];
    for (let i = 0; i < camPts.length; i++) {
      const curr = camPts[i];
      const next = camPts[(i + 1) % camPts.length];
      const currIn = curr.z >= NEAR_Z;
      const nextIn = next.z >= NEAR_Z;
      if (currIn && nextIn) out.push(next);
      else if (currIn && !nextIn) {
        const t = (NEAR_Z - curr.z) / (next.z - curr.z);
        out.push({ x: curr.x + (next.x - curr.x) * t, y: curr.y + (next.y - curr.y) * t, z: NEAR_Z });
      } else if (!currIn && nextIn) {
        const t = (NEAR_Z - curr.z) / (next.z - curr.z);
        out.push({ x: curr.x + (next.x - curr.x) * t, y: curr.y + (next.y - curr.y) * t, z: NEAR_Z });
        out.push(next);
      }
    }
    return out;
  }

  function drawPoly3D(pts, fillStyle, strokeStyle = null, lineWidth = 1) {
    const clipped = clipPolyNear(pts.map((pt) => worldToCam(pt[0], pt[1], pt[2])));
    if (clipped.length < 3) return false;
    ctx.beginPath();
    for (let i = 0; i < clipped.length; i++) {
      const p = camToScreen(clipped[i]);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); }
    if (strokeStyle) { ctx.strokeStyle = strokeStyle; ctx.lineWidth = lineWidth; ctx.stroke(); }
    return true;
  }

  function drawLine3D(a, b, strokeStyle, lineWidth = 2) {
    let c1 = worldToCam(a[0], a[1], a[2]);
    let c2 = worldToCam(b[0], b[1], b[2]);
    if (c1.z < NEAR_Z && c2.z < NEAR_Z) return;
    if (c1.z < NEAR_Z) {
      const t = (NEAR_Z - c1.z) / (c2.z - c1.z);
      c1 = { x: c1.x + (c2.x - c1.x) * t, y: c1.y + (c2.y - c1.y) * t, z: NEAR_Z };
    } else if (c2.z < NEAR_Z) {
      const t = (NEAR_Z - c2.z) / (c1.z - c2.z);
      c2 = { x: c2.x + (c1.x - c2.x) * t, y: c2.y + (c1.y - c2.y) * t, z: NEAR_Z };
    }
    const p1 = camToScreen(c1), p2 = camToScreen(c2);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  // Approximate screen-to-pitch ground intersection (y = 0 plane) for intuitive bowling aim!
  function screenToPitchXZ(sx, sy) {
    const nx = (sx - width * 0.5) / cam.fov;
    const ny = -(sy - height * 0.5) / cam.fov;
    // Ray direction in world space
    const dx = basis.fx + basis.rx * nx + basis.ux * ny;
    const dy = basis.fy + basis.ry * nx + basis.uy * ny;
    const dz = basis.fz + basis.rz * nx + basis.uz * ny;
    if (dy >= -0.02) return null;
    const t = -cam.y / dy;
    if (t <= 0 || t > 80) return null;
    return {
      x: Math.max(-1.45, Math.min(1.45, cam.x + dx * t)),
      z: Math.max(1.0, Math.min(13.5, cam.z + dz * t)),
    };
  }

  // ---------- HUD ----------
  function updateHUD() {
    const mode = MODES[selectedMode];
    roleBadge.textContent = activeRole === 'bat' ? 'BATTING' : 'BOWLING';
    scoreValue.textContent = `${score}/${wickets}`;
    const completedOvers = Math.floor(ballsFaced / 6);
    const remBalls = ballsFaced % 6;
    oversValue.textContent = `${completedOvers}.${remBalls}`;
    if (matchTarget !== null) {
      targetLabel.textContent = 'TARGET';
      bestValue.textContent = String(matchTarget);
      const needed = Math.max(0, matchTarget - score);
      const ballsLeft = Math.max(0, mode.maxBalls - ballsFaced);
      const rrr = ballsLeft > 0 ? ((needed / ballsLeft) * 6).toFixed(1) : '0.0';
      const who = activeRole === 'bat' ? 'YOU NEED' : 'AI NEEDS';
      chaseBar.textContent = `${who} ${needed} FROM ${ballsLeft} · RRR ${rrr}`;
      chaseBar.classList.remove('hidden');
    } else {
      targetLabel.textContent = activeRole === 'bat' ? 'BEST' : 'WKTS';
      bestValue.textContent = activeRole === 'bat' ? String(Math.max(getBest(`${selectedMode}_bat`), score)) : String(wickets);
      chaseBar.classList.add('hidden');
    }
    modeValue.textContent = mode.label;

    deliveryTracker.innerHTML = '';
    overHistory.slice(-6).forEach((item) => {
      const el = document.createElement('span');
      el.className = 'ball-chip';
      if (item === 'W') { el.classList.add('wicket'); el.textContent = 'W'; }
      else if (item === 6) { el.classList.add('six'); el.textContent = '6'; }
      else if (item === 4) { el.classList.add('four'); el.textContent = '4'; }
      else if (item === 0) { el.classList.add('dot'); el.textContent = '•'; }
      else el.textContent = String(item);
      deliveryTracker.appendChild(el);
    });
  }

  function showCall(main, sub, variant = '') {
    callMain.textContent = main;
    callSub.textContent = sub;
    callBanner.className = `call-banner ${variant}`.trim();
    callBanner.classList.remove('hidden');
    callBanner.style.animation = 'none';
    void callBanner.offsetWidth;
    callBanner.style.animation = '';
    callHideTimer = 1.65;
  }

  // ---------- Particles & Zinger Stumps ----------
  function spawnParticles3D(wx, wy, wz, count, color, speed = 5.5) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.9);
      particles.push({
        x: wx, y: wy, z: wz,
        vx: Math.cos(a) * spd, vy: 1.8 + Math.random() * speed * 0.95, vz: Math.sin(a) * spd,
        size: 0.06 + Math.random() * 0.1, color,
        life: 0.5 + Math.random() * 0.55, maxLife: 1.05,
      });
    }
  }

  function triggerShake(mag, duration = 0.22) { shakeMag = mag; shakeTime = duration; }

  function breakStumps() {
    if (stumps.broken) return;
    stumps.broken = true;
    stumps.zingerTimer = 1.4;
    crowdExcite = 1.0;
    stumps.pieces = [
      { x: -0.14, y: 0.36, z: -0.35, vx: -1.8, vy: 3.6, vz: -2.2, rot: 0, vr: -9, w: 0.04, h: 0.72, color: '#e5c17d', bail: false },
      { x: 0.0,   y: 0.36, z: -0.35, vx: 0.4,  vy: 4.5, vz: -2.8, rot: 0, vr: 11, w: 0.04, h: 0.72, color: '#e5c17d', bail: false },
      { x: 0.14,  y: 0.36, z: -0.35, vx: 2.1,  vy: 3.4, vz: -2.0, rot: 0, vr: 8,  w: 0.04, h: 0.72, color: '#e5c17d', bail: false },
      { x: -0.07, y: 0.74, z: -0.35, vx: -2.8, vy: 5.2, vz: -2.5, rot: 0.2, vr: -15, w: 0.13, h: 0.04, color: '#ff3b30', bail: true },
      { x: 0.07,  y: 0.74, z: -0.35, vx: 2.7,  vy: 4.9, vz: -2.5, rot: -0.2, vr: 14, w: 0.13, h: 0.04, color: '#ff3b30', bail: true },
    ];
    spawnParticles3D(0, 0.55, -0.35, 22, '#ff6b4a', 5.2);
  }

  // ---------- Delivery Setup (Both Roles) ----------
  function prepareNextDelivery() {
    const mode = MODES[selectedMode];
    if (wickets >= mode.maxWickets || ballsFaced >= mode.maxBalls || (matchTarget !== null && score >= matchTarget)) {
      finishInnings();
      return;
    }

    stumps.broken = false;
    stumps.pieces = [];
    stumps.zingerTimer = 0;
    batter.swinging = false;
    batter.swingTime = 0;
    batter.hasHitThisBall = false;
    batter.targetShiftX = 0;
    ball.aiChecked = false;
    ball.trail = [];
    ball.hitIsSix = false;
    ball.hitIsFour = false;
    ball.hitCaught = false;
    ball.hitTimer = 0;
    ball.bounced = false;

    fielders.forEach((f) => { f.x = f.homeX; f.z = f.homeZ; });

    const d = DIFFICULTY[selectedDiff] || DIFFICULTY.medium;
    applyDifficultyMeter();

    if (activeRole === 'bat') {
      // RC-Style Adaptive AI Bowler scaled by Easy / Medium / Hard
      const rr = ballsFaced > 0 ? (score / ballsFaced) * 6 : 0;
      const toughPool = [3, 4, 8, 7, 1, 2]; // yorker, bouncer, cutter, googly, swingers
      const normalPool = [0, 1, 2, 5, 6, 3, 4];
      const useTough = Math.random() < d.aiToughProb || rr >= 9 || overHistory.slice(-2).some((b) => b === 4 || b === 6);
      const pool = useTough ? toughPool : normalPool;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      currentDelivery = DELIVERIES[pick];
      currentSpeedKmh = Math.round(
        currentDelivery.speedMin + d.aiSpeedBonus +
        (useTough ? 0.58 : 0.22) * (currentDelivery.speedMax - currentDelivery.speedMin) +
        Math.random() * (currentDelivery.speedMax - currentDelivery.speedMin) * 0.42
      );
      ballTypeLabel.textContent = `${currentDelivery.name} · ${d.label}`;
      ballSpeedLabel.textContent = `${currentSpeedKmh} km/h`;
      ballInfo.classList.remove('hidden');

      const targetX = (Math.random() - 0.5) * (useTough ? 0.52 : 0.85);
      const bounceZ = currentDelivery.bounceZ + (Math.random() - 0.5) * (useTough ? 0.42 : 0.85);
      const bounceX = targetX - currentDelivery.turn * 0.22 * d.aiSwingMult;

      setupBallTrajectory(bounceX, Math.min(12.2, Math.max(1.1, bounceZ)), currentSpeedKmh);
      bowler.runProgress = 0;
      bowler.z = PITCH_LEN + 5.2;
      phase = 'runup';
      phaseTimer = selectedDiff === 'hard' ? 0.62 : 0.72;
    } else {
      // Bowling mode: wait for player to aim & trigger BOWL meter
      currentDelivery = DELIVERIES[selectedDelIdx] || DELIVERIES[0];
      bowlAim.z = currentDelivery.bounceZ;
      bowlAim.needlePos = 0;
      bowlAim.needleDir = 1;
      ballInfo.classList.remove('hidden');
      ballTypeLabel.textContent = `${currentDelivery.name} · ${d.label}`;
      ballSpeedLabel.textContent = 'AIM PITCH';
      bowlAimHint.textContent = 'TAP PITCH TO AIM';
      bowlActionBtn.textContent = 'BOWL';
      bowlMeterWrap.classList.remove('hidden');
      bowler.runProgress = 0;
      bowler.z = PITCH_LEN + 4.8;
      phase = 'aim';
    }
  }

  function setupBallTrajectory(bounceX, bounceZ, speedKmh) {
    ball.x = -0.32 + Math.random() * 0.14;
    ball.y = 2.08;
    ball.z = PITCH_LEN - 0.6;
    ball.bounced = false;
    ball.bounceX = bounceX;
    ball.bounceZ = bounceZ;
    const speedMps = 17.5 + ((speedKmh - 84) / 68) * 12.2;
    ball.vz = -speedMps;
    const tToBounce = (ball.bounceZ - ball.z) / ball.vz;
    ball.vx = (ball.bounceX - ball.x) / tToBounce;
    ball.vy = (0 - ball.y + 0.5 * 9.8 * tToBounce * tToBounce) / tToBounce;
  }

  function handleBowlAction() {
    if (activeRole !== 'bowl' || screen !== 'playing') return;
    const d = DIFFICULTY[selectedDiff] || DIFFICULTY.medium;
    ensureAudio();
    if (phase === 'aim') {
      applyDifficultyMeter();
      phase = 'meter';
      bowlAim.needlePos = 0;
      bowlAim.needleDir = 1;
      bowlAimHint.textContent = 'HIT THE GREEN LINE!';
      bowlActionBtn.textContent = 'RELEASE';
    } else if (phase === 'meter') {
      // Razor-thin WCC/RC-style centered green line around 50%
      const distFromCenter = Math.abs(bowlAim.needlePos - 50);
      if (distFromCenter <= d.perfectWidth * 0.5) {
        bowlAccuracy = 1.0;
        currentSpeedKmh = currentDelivery.speedMax;
      } else if (distFromCenter <= d.goodWidth * 0.5) {
        bowlAccuracy = 0.66;
        currentSpeedKmh = Math.round((currentDelivery.speedMin + currentDelivery.speedMax) / 2);
      } else {
        bowlAccuracy = 0.28;
        currentSpeedKmh = Math.max(76, currentDelivery.speedMin - 12);
      }
      // Larger drift if you miss the thin green line
      const drift = (1 - bowlAccuracy) * (Math.random() - 0.5) * 1.15;
      setupBallTrajectory(bowlAim.x + drift, bowlAim.z, currentSpeedKmh);
      ballSpeedLabel.textContent = `${currentSpeedKmh} km/h`;
      bowlMeterWrap.classList.add('hidden');
      bowler.runProgress = 0;
      bowler.z = PITCH_LEN + 5.2;
      phase = 'runup';
      phaseTimer = 0.62;
    }
  }

  // ---------- Batting Shot Execution ----------
  function triggerShot(shotKey = 'straight', forceLoft = false) {
    if (screen !== 'playing' || activeRole !== 'bat') return;
    if (batter.swinging) return;
    const shot = SHOTS[shotKey] || SHOTS.straight;
    batter.swinging = true;
    batter.swingTime = 0;
    batter.shotKey = shotKey;
    batter.loft = forceLoft || loftHeld || loftToggleActive;
    // Negate shiftX so batter steps right on screen-right shots & left on screen-left shots
    batter.targetShiftX = -shot.shiftX;
    sfxSwing();

    const btn = shotButtons.find((b) => b.dataset.shot === shotKey);
    if (btn) { btn.classList.add('pressed'); setTimeout(() => btn.classList.remove('pressed'), 150); }

    if (phase === 'bowling' && !batter.hasHitThisBall) evaluateContact(false);
  }

  // RC-Style Adaptive AI Batter Decision (when user is bowling!)
  function runAIBatterDecision() {
    if (ball.aiChecked || batter.hasHitThisBall) return;
    ball.aiChecked = true;

    const d = DIFFICULTY[selectedDiff] || DIFFICULTY.medium;
    const mode = MODES[selectedMode];
    const remBalls = Math.max(1, mode.maxBalls - ballsFaced);
    const needed = matchTarget !== null ? Math.max(0, matchTarget - score) : 0;
    const rrr = matchTarget !== null ? (needed / remBalls) * 6 : 9.0;
    const aggressive = matchTarget !== null ? (rrr >= 9.5 || remBalls <= 4) : (selectedDiff !== 'easy');

    const onStumps = Math.abs(ball.bounceX) <= 0.42;
    const perfectBonus = bowlAccuracy >= 0.99 ? 0.20 : 0;
    const missChance = Math.max(0.03, Math.min(0.62,
      d.aiMissBase + bowlAccuracy * 0.22 + perfectBonus +
      (onStumps ? 0.10 : -0.06) +
      (currentDelivery.length === 'yorker' ? 0.10 : 0)
    ));

    const shotPool = currentDelivery.length === 'short'
      ? (aggressive ? ['pull', 'hook', 'cut', 'slog'] : ['pull', 'cut', 'latecut'])
      : currentDelivery.length === 'yorker'
      ? (aggressive ? ['helicopter', 'scoop', 'flick', 'slog'] : ['defend', 'flick', 'straight'])
      : (aggressive ? ['slog', 'helicopter', 'cover', 'pull', 'sweep', 'reverse'] : ['straight', 'cover', 'ondrive', 'flick', 'sweep']);

    const chosen = shotPool[Math.floor(Math.random() * shotPool.length)];
    batter.swinging = true;
    batter.swingTime = 0;
    batter.shotKey = chosen;
    batter.loft = aggressive && Math.random() < (selectedDiff === 'hard' ? 0.82 : 0.65);
    batter.targetShiftX = -SHOTS[chosen].shiftX;
    sfxSwing();

    if (Math.random() < missChance) {
      return;
    }

    // Punishes missed-line balls hard on Medium / Hard!
    const pressureBoost = aggressive ? d.aiAggroBoost : 0.06;
    const qRoll = Math.random() + (1 - bowlAccuracy) * 0.52 + pressureBoost + d.aiQBoost;
    let forcedQuality = 'edge';
    if (qRoll > 0.96) forcedQuality = 'perfect';
    else if (qRoll > 0.52) forcedQuality = 'good';
    evaluateContact(true, forcedQuality);
  }

  function evaluateContact(isAI = false, forcedQuality = null) {
    const d = DIFFICULTY[selectedDiff] || DIFFICULTY.medium;
    const shot = SHOTS[batter.shotKey] || SHOTS.straight;
    const idealZ = 0.85;
    const distZ = ball.z - idealZ;
    const timeErr = Math.abs(distZ / (Math.abs(ball.vz) || 20));
    if (!isAI && timeErr > 0.26 * (0.75 + d.batTimingMult * 0.25)) return;

    batter.hasHitThisBall = true;
    const lengthBonus = shot.idealLengths.includes(currentDelivery.length) ? 1.0 : 0.72;
    const isDefend = batter.shotKey === 'defend';

    let timingQuality = forcedQuality || 'edge';
    let timingText = isAI ? 'AI SHOT' : (distZ > 0 ? 'EARLY' : 'LATE');
    if (!forcedQuality) {
      // Narrow WCC/RC-style perfect timing window scaled by Easy / Medium / Hard!
      const perfectWin = shot.timingWin * 0.42 * d.batTimingMult;
      const goodWin = shot.timingWin * 0.96 * d.batTimingMult;
      if (timeErr <= perfectWin) { timingQuality = 'perfect'; timingText = 'PERFECT'; }
      else if (timeErr <= goodWin) { timingQuality = 'good'; timingText = 'GOOD'; }
    }

    const azDeg = shot.azDeg + (Math.random() - 0.5) * shot.azSpread;
    const azRad = (azDeg * Math.PI) / 180;
    const useLoft = batter.loft && !isDefend;
    const elev = useLoft ? shot.loftElev : shot.elev;

    let speedOut = 0, outcome = 0, isSix = false, isFour = false, caught = false;

    if (isDefend) {
      speedOut = 7.5 + Math.random() * 4;
      outcome = timingQuality === 'perfect' && Math.random() < 0.2 ? 1 : 0;
      sfxBatHit('good', true);
      spawnParticles3D(ball.x, ball.y, ball.z, 6, '#e2e8f0', 2.2);
    } else if (timingQuality === 'perfect') {
      if (lengthBonus >= 1.0 && (useLoft || elev >= 0.52 || Math.random() < 0.44)) {
        outcome = 6; isSix = true; speedOut = 33.5 * shot.power;
        crowdExcite = 1.0;
      } else {
        outcome = 4; isFour = true; speedOut = 29.0 * shot.power;
        crowdExcite = 0.75;
      }
      sfxBatHit('perfect');
      triggerShake(isSix ? 10 : 6, 0.25);
      flashAlpha = isSix ? 0.22 : 0.12;
      flashColor = isSix ? '#f0b429' : '#60a5fa';
      spawnParticles3D(ball.x, ball.y, ball.z, isSix ? 36 : 20, isSix ? '#facc15' : '#93c5fd', 8.0);
    } else if (timingQuality === 'good') {
      const r = Math.random();
      const catchRisk = isAI ? 0.18 : d.batLoftMistimeCatch;
      if ((useLoft && lengthBonus < 1.0) && r < catchRisk) { caught = true; speedOut = 18.5; crowdExcite = 0.9; }
      else if (r < 0.40 * lengthBonus) { outcome = 4; isFour = true; speedOut = 26.5; crowdExcite = 0.65; }
      else if (r < 0.76) { outcome = 2; speedOut = 19.5; }
      else { outcome = 1; speedOut = 13.5; }
      sfxBatHit('good');
      triggerShake(4, 0.16);
      spawnParticles3D(ball.x, ball.y, ball.z, 12, '#fef08a', 4.5);
    } else {
      const r = Math.random();
      const edgeCatch = isAI ? 0.36 : d.batEdgeCaughtChance;
      if (r < edgeCatch) { caught = true; speedOut = 14.5; crowdExcite = 0.95; }
      else if (r < edgeCatch + 0.28) { outcome = 1; speedOut = 12.0; }
      else { outcome = 0; speedOut = 8.0; }
      sfxBatHit('edge');
      spawnParticles3D(ball.x, ball.y, ball.z, 6, '#f8fafc', 3.0);
    }

    // FIX: negate sin(azRad) because batting camera right vector rx = -1,
    // so positive azDeg (cover/cut/swipe-right) launches RIGHT on screen and negative (pull/on-drive/swipe-left) launches LEFT!
    const horiz = Math.cos(elev) * speedOut;
    ball.vx = -Math.sin(azRad) * horiz;
    ball.vz = Math.cos(azRad) * horiz;
    ball.vy = Math.sin(elev) * speedOut + (isSix ? 5.6 : caught ? 4.8 : 0.8);
    ball.bounced = false;
    ball.trail = [];
    ball.hitOutcome = outcome;
    ball.hitIsSix = isSix;
    ball.hitIsFour = isFour;
    ball.hitCaught = caught;
    ball.hitTimer = 0;

    const wwLen = isSix ? 1.0 : isFour ? 0.94 : outcome === 2 ? 0.65 : outcome === 1 ? 0.42 : 0.22;
    wagonWheel.push({
      x: Math.sin(azRad) * wwLen, z: Math.cos(azRad) * wwLen,
      color: caught ? '#ef4444' : isSix ? '#f0b429' : isFour ? '#60a5fa' : outcome > 0 ? '#4ade80' : '#94a3b8',
    });
    if (wagonWheel.length > 24) wagonWheel.shift();

    phase = 'flight';
    ballInfo.classList.add('hidden');
    const subText = `${shot.name} · ${timingText}`;
    if (caught) {
      wickets += 1; ballsFaced += 1; overHistory.push('W');
      sfxCrowd(true); showCall('CAUGHT!', subText, 'wicket');
    } else if (isSix) {
      score += 6; sixes += 1; ballsFaced += 1; overHistory.push(6);
      sfxCrowd(true); showCall('SIX!', subText, 'six');
    } else if (isFour) {
      score += 4; fours += 1; ballsFaced += 1; overHistory.push(4);
      sfxCrowd(true); showCall('FOUR!', subText, 'four');
    } else if (outcome > 0) {
      score += outcome; ballsFaced += 1; overHistory.push(outcome);
      showCall(outcome === 1 ? '1 RUN' : `${outcome} RUNS`, subText);
    } else {
      ballsFaced += 1; if (activeRole === 'bowl') dotsBowled += 1; overHistory.push(0);
      showCall(isDefend ? 'SOLID BLOCK' : 'DOT BALL', subText);
    }

    if (activeRole === 'bat' && score > getBest(`${selectedMode}_bat`)) setBest(`${selectedMode}_bat`, score);
    updateHUD();
  }

  function handleMissedBall() {
    ballsFaced += 1;
    const hitStumps = Math.abs(ball.x) <= 0.34 && ball.y <= 0.96;
    if (hitStumps) {
      wickets += 1; overHistory.push('W');
      breakStumps(); sfxWicket(); triggerShake(12, 0.32);
      flashAlpha = 0.24; flashColor = '#ef4444';
      showCall('BOWLED!', 'ZINGER BAILS LIT!', 'wicket');
    } else {
      if (activeRole === 'bowl') dotsBowled += 1;
      overHistory.push(0);
      showCall('DOT BALL', activeRole === 'bowl' ? 'BEAT THE BAT!' : 'MISSED');
    }
    ballInfo.classList.add('hidden');
    updateHUD();
    phase = 'result';
    phaseTimer = 1.25;
  }

  // ---------- Match & Innings Flow ----------
  function startInnings(role) {
    activeRole = role;
    score = 0; wickets = 0; ballsFaced = 0; fours = 0; sixes = 0; dotsBowled = 0;
    overHistory = []; wagonWheel = []; particles = [];
    callHideTimer = 0;
    callBanner.classList.add('hidden');
    startOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    hud.classList.remove('hidden');

    if (activeRole === 'bat') {
      shotControls.classList.remove('hidden');
      powerToggleWrap.classList.remove('hidden');
      deliveryControls.classList.add('hidden');
      bowlMeterWrap.classList.add('hidden');
    } else {
      shotControls.classList.add('hidden');
      powerToggleWrap.classList.add('hidden');
      deliveryControls.classList.remove('hidden');
    }
    updateHUD();
    prepareNextDelivery();
  }

  let firstInningsRole = 'bat';
  let pendingStartRole = 'bat';
  let tossSpinning = false;

  function openToss() {
    screen = 'toss';
    startOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    ballInfo.classList.add('hidden');
    chaseBar.classList.add('hidden');
    shotControls.classList.add('hidden');
    deliveryControls.classList.add('hidden');
    powerToggleWrap.classList.add('hidden');
    bowlMeterWrap.classList.add('hidden');
    callBanner.classList.add('hidden');

    tossCoin.classList.remove('spinning');
    coinFaceText.textContent = 'H';
    tossHeading.textContent = 'CALL THE TOSS';
    tossSub.textContent = 'Choose Heads or Tails to decide who bats first.';
    tossCallBtns.classList.remove('hidden');
    tossChoiceBtns.classList.add('hidden');
    tossStartBtn.classList.add('hidden');
    tossOverlay.classList.remove('hidden');
  }

  function flipToss(userCall) {
    if (tossSpinning) return;
    tossSpinning = true;
    ensureAudio();
    tossCallBtns.classList.add('hidden');
    tossHeading.textContent = 'FLIPPING...';
    tossSub.textContent = `You called ${userCall.toUpperCase()}`;
    tossCoin.classList.remove('spinning');
    void tossCoin.offsetWidth;
    tossCoin.classList.add('spinning');
    playTone(880, 0.08, 'triangle', 0.14, 1320);

    const result = Math.random() < 0.5 ? 'heads' : 'tails';
    const userWon = result === userCall;

    setTimeout(() => {
      tossSpinning = false;
      coinFaceText.textContent = result === 'heads' ? 'H' : 'T';
      if (userWon) {
        tossHeading.textContent = 'YOU WON THE TOSS!';
        tossSub.textContent = `It's ${result.toUpperCase()}. Choose to bat or bowl first.`;
        tossChoiceBtns.classList.remove('hidden');
      } else {
        const aiChoosesBat = Math.random() < 0.55;
        pendingStartRole = aiChoosesBat ? 'bowl' : 'bat';
        tossHeading.textContent = 'AI WON THE TOSS';
        tossSub.textContent = `It's ${result.toUpperCase()}. AI elected to ${aiChoosesBat ? 'BAT' : 'BOWL'} first.`;
        tossStartBtn.textContent = aiChoosesBat ? 'BOWL FIRST' : 'BAT FIRST';
        tossStartBtn.classList.remove('hidden');
      }
    }, 1260);
  }

  function startMatchWithRole(startingRole) {
    inningsNum = 1;
    firstInningsRole = startingRole;
    firstInningsScore = null;
    matchTarget = null;
    tossOverlay.classList.add('hidden');
    screen = 'playing';
    startInnings(startingRole);
  }

  function startMatch() {
    openToss();
  }

  function finishInnings() {
    screen = 'gameover';
    shotControls.classList.add('hidden');
    deliveryControls.classList.add('hidden');
    powerToggleWrap.classList.add('hidden');
    bowlMeterWrap.classList.add('hidden');
    ballInfo.classList.add('hidden');
    chaseBar.classList.add('hidden');
    callBanner.classList.add('hidden');

    const completedOvers = Math.floor(ballsFaced / 6);
    const remBalls = ballsFaced % 6;

    if (inningsNum === 1) {
      firstInningsScore = score;
      matchTarget = score + 1;
      const nextRole = firstInningsRole === 'bat' ? 'bowl' : 'bat';
      summaryTag.textContent = 'INNINGS BREAK';
      finalScore.textContent = `${score}/${wickets}`;
      finalMeta.textContent = nextRole === 'bowl'
        ? `Target set for AI: ${matchTarget} runs`
        : `AI set ${matchTarget} runs to win`;
      stat1Label.textContent = 'FOURS'; summaryBest.textContent = String(fours);
      stat2Label.textContent = 'SIXES'; summaryFours.textContent = String(sixes);
      stat3Label.textContent = 'OVERS'; summarySixes.textContent = `${completedOvers}.${remBalls}`;
      nextInningsBtn.textContent = nextRole === 'bowl' ? 'BOWL TO DEFEND' : 'BAT TO CHASE';
      nextInningsBtn.classList.remove('hidden');
      playAgainBtn.classList.add('hidden');
    } else {
      const userChasing = firstInningsRole === 'bowl';
      let userWon = false;
      let marginText = '';
      if (userChasing) {
        userWon = score >= matchTarget;
        const wktsLeft = MODES[selectedMode].maxWickets - wickets;
        marginText = userWon
          ? `WON BY ${wktsLeft} WKT${wktsLeft === 1 ? '' : 'S'}`
          : score === firstInningsScore
          ? 'MATCH TIED'
          : `LOST BY ${firstInningsScore - score} RUNS`;
        summaryTag.textContent = userWon ? 'VICTORY!' : score === firstInningsScore ? 'TIED MATCH' : 'DEFEAT';
        finalScore.textContent = marginText;
        finalMeta.textContent = `AI: ${firstInningsScore} · You: ${score}/${wickets} (${completedOvers}.${remBalls} ov)`;
        stat1Label.textContent = 'FOURS'; summaryBest.textContent = String(fours);
        stat2Label.textContent = 'SIXES'; summaryFours.textContent = String(sixes);
        stat3Label.textContent = 'OVERS'; summarySixes.textContent = `${completedOvers}.${remBalls}`;
      } else {
        userWon = score < matchTarget;
        marginText = userWon
          ? `WON BY ${matchTarget - 1 - score} RUNS`
          : score === firstInningsScore
          ? 'MATCH TIED'
          : `AI CHASED ${matchTarget}`;
        summaryTag.textContent = userWon ? 'VICTORY!' : score === firstInningsScore ? 'TIED MATCH' : 'DEFEAT';
        finalScore.textContent = marginText;
        finalMeta.textContent = `You: ${firstInningsScore} · AI: ${score}/${wickets} (${completedOvers}.${remBalls} ov)`;
        stat1Label.textContent = 'WKTS'; summaryBest.textContent = String(wickets);
        stat2Label.textContent = 'DOTS'; summaryFours.textContent = String(dotsBowled);
        stat3Label.textContent = 'OVERS'; summarySixes.textContent = `${completedOvers}.${remBalls}`;
      }
      nextInningsBtn.classList.add('hidden');
      playAgainBtn.classList.remove('hidden');
    }

    gameOverOverlay.classList.remove('hidden');
  }

  // ---------- 8-Way Swipe Resolver ----------
  function resolveSwipeShot(dx, dy) {
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg >= -112.5 && deg < -67.5) return 'straight';
    if (deg >= -67.5 && deg < -22.5) return 'cover';
    if (deg >= -22.5 && deg < 22.5) return 'cut';
    if (deg >= 22.5 && deg < 67.5) return 'helicopter';
    if (deg >= 67.5 && deg < 112.5) return 'scoop';
    if (deg >= 112.5 && deg < 157.5) return 'sweep';
    if (deg >= -157.5 && deg < -112.5) return 'ondrive';
    return 'pull';
  }

  // ---------- Event Listeners ----------
  roleButtons.forEach((btn) => btn.addEventListener('click', () => {
    roleButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedRole = btn.dataset.role;
  }));

  modeButtons.forEach((btn) => btn.addEventListener('click', () => {
    modeButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedMode = btn.dataset.mode;
  }));

  diffButtons.forEach((btn) => btn.addEventListener('click', () => {
    diffButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedDiff = btn.dataset.diff;
    applyDifficultyMeter();
  }));

  playBtn.addEventListener('click', () => { ensureAudio(); openToss(); });
  headsBtn.addEventListener('click', () => flipToss('heads'));
  tailsBtn.addEventListener('click', () => flipToss('tails'));
  chooseBatBtn.addEventListener('click', () => { ensureAudio(); startMatchWithRole('bat'); });
  chooseBowlBtn.addEventListener('click', () => { ensureAudio(); startMatchWithRole('bowl'); });
  tossStartBtn.addEventListener('click', () => { ensureAudio(); startMatchWithRole(pendingStartRole); });
  playAgainBtn.addEventListener('click', () => { ensureAudio(); openToss(); });
  nextInningsBtn.addEventListener('click', () => {
    ensureAudio();
    inningsNum = 2;
    screen = 'playing';
    startInnings(firstInningsRole === 'bat' ? 'bowl' : 'bat');
  });

  function goToMenu() {
    screen = 'menu';
    matchTarget = null;
    firstInningsScore = null;
    gameOverOverlay.classList.add('hidden');
    tossOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    ballInfo.classList.add('hidden');
    chaseBar.classList.add('hidden');
    shotControls.classList.add('hidden');
    deliveryControls.classList.add('hidden');
    powerToggleWrap.classList.add('hidden');
    bowlMeterWrap.classList.add('hidden');
    callBanner.classList.add('hidden');
    startOverlay.classList.remove('hidden');
  }

  menuBtn.addEventListener('click', goToMenu);
  switchRoleBtn.addEventListener('click', goToMenu);
  restartBtn.addEventListener('click', () => { if (screen === 'playing') startMatch(); });

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    soundOnIcon.classList.toggle('hidden', muted);
    soundOffIcon.classList.toggle('hidden', !muted);
  });

  loftToggleBtn.addEventListener('click', () => {
    loftToggleActive = !loftToggleActive;
    loftToggleBtn.classList.toggle('active', loftToggleActive);
    loftToggleBtn.setAttribute('aria-pressed', String(loftToggleActive));
  });

  shotButtons.forEach((btn) => btn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    triggerShot(btn.dataset.shot, false);
  }));

  delButtons.forEach((btn) => btn.addEventListener('click', () => {
    delButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedDelIdx = Number(btn.dataset.del || 0);
    if (activeRole === 'bowl' && phase === 'aim') {
      currentDelivery = DELIVERIES[selectedDelIdx];
      bowlAim.z = currentDelivery.bounceZ;
      ballTypeLabel.textContent = currentDelivery.name;
    }
  }));

  bowlActionBtn.addEventListener('click', handleBowlAction);

  // Canvas Pointer: Aiming when bowling, 8-Way Swipe when batting
  canvas.addEventListener('pointerdown', (e) => {
    if (screen !== 'playing') return;
    ensureAudio();
    if (activeRole === 'bowl') {
      if (phase === 'aim') {
        const hit = screenToPitchXZ(e.clientX, e.clientY);
        if (hit) { bowlAim.x = hit.x; bowlAim.z = hit.z; }
      } else if (phase === 'meter') {
        handleBowlAction();
      }
      return;
    }
    swipe.active = true;
    swipe.pointerId = e.pointerId;
    swipe.startX = e.clientX; swipe.startY = e.clientY;
    swipe.currX = e.clientX; swipe.currY = e.clientY;
    swipe.previewShot = null;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activeRole === 'bowl' && phase === 'aim' && e.buttons > 0) {
      const hit = screenToPitchXZ(e.clientX, e.clientY);
      if (hit) { bowlAim.x = hit.x; bowlAim.z = hit.z; }
      return;
    }
    if (!swipe.active || e.pointerId !== swipe.pointerId) return;
    swipe.currX = e.clientX; swipe.currY = e.clientY;
    swipe.previewShot = Math.hypot(swipe.currX - swipe.startX, swipe.currY - swipe.startY) >= 18
      ? resolveSwipeShot(swipe.currX - swipe.startX, swipe.currY - swipe.startY) : null;
  });

  function endSwipe(e) {
    if (!swipe.active || (e.pointerId !== undefined && e.pointerId !== swipe.pointerId)) return;
    const dx = swipe.currX - swipe.startX;
    const dy = swipe.currY - swipe.startY;
    const dist = Math.hypot(dx, dy);
    try { canvas.releasePointerCapture(swipe.pointerId); } catch { /* ignore */ }
    swipe.active = false; swipe.pointerId = null; swipe.previewShot = null;
    if (screen !== 'playing' || activeRole !== 'bat') return;
    if (dist >= 18) triggerShot(resolveSwipeShot(dx, dy), dist > 110);
    else {
      const relX = e.clientX / width;
      if (relX < 0.32) triggerShot('pull', false);
      else if (relX > 0.68) triggerShot('cover', false);
      else triggerShot('straight', false);
    }
  }
  canvas.addEventListener('pointerup', endSwipe);
  canvas.addEventListener('pointercancel', endSwipe);

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.key === 'Shift') { loftHeld = true; loftToggleBtn.classList.add('active'); return; }
    if (screen === 'menu' && (e.code === 'Space' || e.code === 'Enter')) { ensureAudio(); startMatch(); return; }
    if (screen !== 'playing' || e.repeat) return;
    ensureAudio();

    if (activeRole === 'bowl') {
      if (e.code === 'Space' || e.code === 'Enter') handleBowlAction();
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') bowlAim.x = Math.min(1.4, bowlAim.x + 0.25);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') bowlAim.x = Math.max(-1.4, bowlAim.x - 0.25);
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') bowlAim.z = Math.max(1.2, bowlAim.z - 0.8);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') bowlAim.z = Math.min(12.5, bowlAim.z + 0.8);
      return;
    }

    switch (e.code) {
      case 'Space': case 'ArrowUp': triggerShot('straight', loftHeld); break;
      case 'KeyW': triggerShot('slog', true); break;
      case 'KeyA': case 'ArrowLeft': triggerShot('pull', loftHeld); break;
      case 'KeyD': case 'ArrowRight': triggerShot('cut', loftHeld); break;
      case 'KeyQ': triggerShot('ondrive', loftHeld); break;
      case 'KeyE': triggerShot('cover', loftHeld); break;
      case 'KeyF': triggerShot('flick', loftHeld); break;
      case 'KeyL': triggerShot('latecut', loftHeld); break;
      case 'KeyR': triggerShot('reverse', loftHeld); break;
      case 'KeyH': triggerShot('helicopter', true); break;
      case 'KeyS': case 'ArrowDown': triggerShot('scoop', true); break;
      case 'Digit1': triggerShot('sweep', loftHeld); break;
      case 'Digit3': triggerShot('hook', true); break;
      case 'KeyB': triggerShot('defend', false); break;
      default: break;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') { loftHeld = false; if (!loftToggleActive) loftToggleBtn.classList.remove('active'); }
  });

  // ---------- Update ----------
  let lastTime = performance.now();
  function lerp(a, b, t) { return a + (b - a) * t; }

  function update(dt) {
    if (callHideTimer > 0) { callHideTimer -= dt; if (callHideTimer <= 0) callBanner.classList.add('hidden'); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 0.65);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (crowdExcite > 0) crowdExcite = Math.max(0, crowdExcite - dt * 0.45);
    if (stumps.zingerTimer > 0) stumps.zingerTimer = Math.max(0, stumps.zingerTimer - dt);

    // Drift clouds gently
    clouds.forEach((c) => { c.x += c.spd * dt; if (c.x > 1.25) c.x = -0.35; });

    batter.shiftX = lerp(batter.shiftX, batter.swinging ? batter.targetShiftX : 0, Math.min(1, dt * 14));

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02) { p.y = 0.02; p.vy = -p.vy * 0.32; }
    }

    if (stumps.broken) {
      stumps.pieces.forEach((s) => {
        s.vy -= 11.5 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rot += s.vr * dt;
        if (s.y < 0.04) { s.y = 0.04; s.vy = -s.vy * 0.25; s.vx *= 0.85; s.vz *= 0.85; }
      });
    }

    if (batter.swinging) {
      batter.swingTime += dt;
      if (activeRole === 'bat' && phase === 'bowling' && !batter.hasHitThisBall && batter.swingTime < 0.16) {
        evaluateContact(false);
      }
      if (batter.swingTime >= batter.swingDuration) batter.swinging = false;
    }

    if (screen === 'playing') {
      if (phase === 'meter') {
        bowlAim.needlePos += bowlAim.needleDir * bowlAim.needleSpeed * dt;
        if (bowlAim.needlePos >= 100) { bowlAim.needlePos = 100; bowlAim.needleDir = -1; }
        if (bowlAim.needlePos <= 0) { bowlAim.needlePos = 0; bowlAim.needleDir = 1; }
        bowlNeedle.style.left = `${bowlAim.needlePos}%`;
      } else if (phase === 'runup') {
        phaseTimer -= dt;
        bowler.runProgress = Math.min(1, 1 - phaseTimer / (activeRole === 'bowl' ? 0.65 : 0.72));
        bowler.z = lerp(PITCH_LEN + 5.2, PITCH_LEN - 0.5, bowler.runProgress);
        bowler.armAngle = bowler.runProgress * Math.PI * 1.65;
        if (phaseTimer <= 0) phase = 'bowling';
      } else if (phase === 'bowling') {
        ball.seamAngle += dt * 18;
        if (!ball.bounced) ball.vx += currentDelivery.swing * dt;
        else ball.vx += currentDelivery.turn * dt;
        ball.vy -= 9.8 * dt;
        ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;

        if (ball.y <= 0.036 && !ball.bounced) {
          ball.y = 0.036; ball.bounced = true;
          ball.vy = Math.abs(ball.vy) * currentDelivery.bounceMult + 1.15;
          ball.vx += currentDelivery.turn * 0.85;
          sfxBounce();
          spawnParticles3D(ball.x, 0.06, ball.z, 9, '#e2c997', 2.4);
        }

        if (activeRole === 'bowl' && !ball.aiChecked && ball.z <= 2.3) {
          runAIBatterDecision();
        }

        ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
        if (ball.trail.length > 20) ball.trail.shift();

        if (ball.z <= -0.65 && !batter.hasHitThisBall) handleMissedBall();
      } else if (phase === 'flight') {
        ball.hitTimer += dt;
        ball.vy -= 9.8 * dt;
        ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.z += ball.vz * dt;
        if (ball.y <= 0.05) { ball.y = 0.05; ball.vy = Math.abs(ball.vy) * 0.36; ball.vx *= 0.88; ball.vz *= 0.88; }
        fielders.forEach((f) => {
          const dx = ball.x - f.x, dz = ball.z - f.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.8 && dist < 34) { f.x += (dx / dist) * 6.8 * dt; f.z += (dz / dist) * 6.8 * dt; }
        });
        ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
        if (ball.trail.length > 34) ball.trail.shift();
        if (ball.hitTimer >= 1.9) prepareNextDelivery();
      } else if (phase === 'result') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) prepareNextDelivery();
      }
    }

    // Dynamic 3D Camera Choreography (Switches smoothly between Batting View & Bowling View!)
    let gx = 0, gy = 3.05, gz = -6.0, gtx = 0, gty = 0.95, gtz = 12.0;

    if (screen === 'menu') {
      const t = performance.now() * 0.00024;
      gx = Math.sin(t) * 7.2; gy = 4.4 + Math.cos(t * 1.3) * 0.5; gz = -7.0;
      gtx = 0; gty = 1.0; gtz = 10.5;
    } else if (phase === 'flight') {
      const follow = Math.min(1, ball.hitTimer * 2.1);
      gx = lerp(0, ball.x * 0.32, follow);
      gy = lerp(3.4, Math.min(19, 10.5 + ball.y * 0.42), follow);
      gz = lerp(activeRole === 'bowl' ? 24.0 : -6.0, -18.5, follow);
      gtx = lerp(0, ball.x * 0.65, follow);
      gty = lerp(1.0, Math.max(1.0, ball.y * 0.55), follow);
      gtz = lerp(10.0, ball.z * 0.62 + 6.0, follow);
    } else if (activeRole === 'bowl') {
      // Elevated broadcast camera right behind the bowler!
      gx = 0.55; gy = 3.55; gz = PITCH_LEN + 6.2;
      gtx = bowlAim.x * 0.35; gty = 0.6; gtz = 2.0;
    } else if (phase === 'bowling') {
      gx = ball.x * 0.14; gy = 2.9; gz = -5.85;
      gtx = ball.x * 0.25; gty = 0.92; gtz = Math.max(6, ball.z * 0.65);
    }

    const rate = Math.min(1, dt * (phase === 'flight' ? 4.0 : 5.5));
    cam.x = lerp(cam.x, gx, rate); cam.y = lerp(cam.y, gy, rate); cam.z = lerp(cam.z, gz, rate);
    cam.tx = lerp(cam.tx, gtx, rate); cam.ty = lerp(cam.ty, gty, rate); cam.tz = lerp(cam.tz, gtz, rate);
    basis = getCameraBasis();
  }

  // ---------- Enhanced 3D Rendering ----------
  function drawSkyAndStadiumBowl() {
    const now = performance.now() * 0.001;
    const sky = ctx.createLinearGradient(0, 0, 0, height * 0.56);
    sky.addColorStop(0, '#051220');
    sky.addColorStop(0.38, '#0f2f45');
    sky.addColorStop(0.76, '#1b4f58');
    sky.addColorStop(1, '#2f5f4e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Twinkling stars
    stars.forEach((s) => {
      const a = 0.25 + 0.55 * Math.abs(Math.sin(now * 1.4 + s.twinkle));
      ctx.fillStyle = `rgba(255, 252, 232, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Soft drifting dusk clouds
    clouds.forEach((c) => {
      ctx.fillStyle = 'rgba(220, 235, 240, 0.07)';
      ctx.beginPath();
      ctx.ellipse(c.x * width, c.y * height, c.w * width * 0.5, c.h * height, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    const horizon = project3D(0, 0, activeRole === 'bowl' ? -120 : 120);
    const rawHy = horizon && Number.isFinite(horizon.y) ? horizon.y : height * 0.28;
    const hy = Math.max(40, Math.min(height * 0.65, rawHy));

    // Warm golden stadium horizon glow
    const hGlow = ctx.createLinearGradient(0, hy - 95, 0, hy + 40);
    hGlow.addColorStop(0, 'rgba(240, 180, 41, 0)');
    hGlow.addColorStop(0.65, 'rgba(251, 191, 36, 0.14)');
    hGlow.addColorStop(1, 'rgba(18, 70, 38, 0.92)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, hy - 95, width, 135);

    // Base grass
    ctx.fillStyle = '#134426';
    ctx.fillRect(0, Math.max(0, hy - 2), width, height - Math.max(0, hy - 2));

    // Curved outfield
    const segments = 48;
    const ovalPts = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      ovalPts.push([Math.cos(a) * (BOUNDARY_R + 4), 0, Math.sin(a) * (BOUNDARY_R + 4) + 10]);
    }
    drawPoly3D(ovalPts, '#1c6337', null);

    // Dual-tone mowed stripes + subtle sunlit center sheen
    for (let z = -38; z <= 64; z += 5.5) {
      if (Math.floor(z / 5.5) % 2 === 0) continue;
      drawPoly3D(
        [[-52, 0.01, z], [52, 0.01, z], [52, 0.01, z + 2.75], [-52, 0.01, z + 2.75]],
        'rgba(255,255,255,0.042)'
      );
    }

    // Boundary rope & 30-yard circle
    for (let i = 0; i < segments; i++) {
      const a1 = (i / segments) * Math.PI * 2;
      const a2 = ((i + 1) / segments) * Math.PI * 2;
      drawLine3D(
        [Math.cos(a1) * BOUNDARY_R, 0.04, Math.sin(a1) * BOUNDARY_R + 10],
        [Math.cos(a2) * BOUNDARY_R, 0.04, Math.sin(a2) * BOUNDARY_R + 10],
        'rgba(248,250,252,0.82)', 3
      );
    }
    for (let i = 0; i < 36; i++) {
      if (i % 2 === 1) continue;
      const a1 = (i / 36) * Math.PI * 2, a2 = ((i + 1) / 36) * Math.PI * 2;
      drawLine3D(
        [Math.cos(a1) * INNER_CIRCLE_R, 0.03, Math.sin(a1) * INNER_CIRCLE_R + 10],
        [Math.cos(a2) * INNER_CIRCLE_R, 0.03, Math.sin(a2) * INNER_CIRCLE_R + 10],
        'rgba(248,250,252,0.38)', 1.8
      );
    }

    // Multi-tier 3D Stadium Bowl + LED Boards + Roof Trusses
    const standR = BOUNDARY_R + 5.5;
    for (let i = 0; i < 32; i++) {
      const a1 = (i / 32) * Math.PI * 2, a2 = ((i + 1) / 32) * Math.PI * 2;
      const x1 = Math.cos(a1) * standR, z1 = Math.sin(a1) * standR + 10;
      const x2 = Math.cos(a2) * standR, z2 = Math.sin(a2) * standR + 10;
      const adColor = i % 3 === 0 ? '#1d4ed8' : i % 3 === 1 ? '#0f766e' : '#9a3412';
      drawPoly3D([[x1, 0, z1], [x2, 0, z2], [x2, 2.0, z2], [x1, 2.0, z1]], adColor, 'rgba(255,255,255,0.22)', 0.9);
      drawPoly3D([[x1, 2.0, z1], [x2, 2.0, z2], [x2 * 1.12, 13.5, z2 * 1.06], [x1 * 1.12, 13.5, z1 * 1.06]],
        i % 2 === 0 ? '#0f2019' : '#152b22', 'rgba(255,255,255,0.06)', 0.8);
      drawLine3D([x1 * 1.12, 13.8, z1 * 1.06], [x2 * 1.12, 13.8, z2 * 1.06], 'rgba(241, 245, 249, 0.34)', 2.2);
    }

    // Animated crowd flecks (shimmer brighter on 4/6/Wicket!)
    const exciteBoost = crowdExcite * 0.48;
    crowdDots.forEach((d, idx) => {
      const a = ((d.seg + d.u) / 32) * Math.PI * 2;
      const rScale = 1.01 + d.v * 0.1;
      const y = 2.6 + d.v * 9.8 + (crowdExcite > 0.1 ? Math.sin(now * 16 + idx) * 0.35 * crowdExcite : 0);
      const p = project3D(Math.cos(a) * standR * rScale, y, Math.sin(a) * standR * rScale + 10);
      if (!p || p.x < -10 || p.x > width + 10) return;
      ctx.globalAlpha = 0.28 + exciteBoost;
      ctx.fillStyle = d.color;
      ctx.fillRect(p.x, p.y, Math.max(1.5, p.scale * 0.24), Math.max(1.5, p.scale * 0.24));
    });
    ctx.globalAlpha = 1;

    // 3D Floodlight Pylons + Volumetric Diagonal Beams
    const towers = [[-40, 48], [40, 48], [-44, -24], [44, -24]];
    towers.forEach(([tx, tz]) => {
      const base = project3D(tx, 0, tz);
      const top = project3D(tx, 30, tz);
      if (!base || !top) return;

      // Soft volumetric light beam aiming toward the center pitch
      const center = project3D(0, 0, 10);
      if (center) {
        ctx.save();
        const beamGrad = ctx.createLinearGradient(top.x, top.y, center.x, center.y);
        beamGrad.addColorStop(0, 'rgba(255, 250, 210, 0.16)');
        beamGrad.addColorStop(1, 'rgba(255, 250, 210, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(top.x - 10, top.y);
        ctx.lineTo(top.x + 10, top.y);
        ctx.lineTo(center.x + 120, center.y);
        ctx.lineTo(center.x - 120, center.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(2, top.scale * 0.65);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();

      const r = Math.max(12, top.scale * 6.5);
      const g = ctx.createRadialGradient(top.x, top.y, 2, top.x, top.y, r * 2.3);
      g.addColorStop(0, 'rgba(255, 253, 232, 0.98)');
      g.addColorStop(0.25, 'rgba(255, 244, 188, 0.4)');
      g.addColorStop(1, 'rgba(255, 244, 188, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(top.x, top.y, r * 2.3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Sightscreen (at both ends so bowling view looks just as rich!)
    const ssZ1 = PITCH_LEN + 18;
    const ssZ2 = -18;
    drawPoly3D([[-5.2, 0, ssZ1], [5.2, 0, ssZ1], [5.2, 5.4, ssZ1], [-5.2, 5.4, ssZ1]], '#edf2ef', '#64748b', 2);
    drawPoly3D([[-5.2, 0, ssZ2], [5.2, 0, ssZ2], [5.2, 5.4, ssZ2], [-5.2, 5.4, ssZ2]], '#edf2ef', '#64748b', 2);
  }

  function drawPitch3D() {
    drawPoly3D(
      [[-PITCH_HALF_W - 0.14, 0.015, -3.2], [PITCH_HALF_W + 0.14, 0.015, -3.2], [PITCH_HALF_W + 0.14, 0.015, PITCH_LEN + 2.8], [-PITCH_HALF_W - 0.14, 0.015, PITCH_LEN + 2.8]],
      '#9d7d47'
    );
    drawPoly3D(
      [[-PITCH_HALF_W, 0.02, -3.0], [PITCH_HALF_W, 0.02, -3.0], [PITCH_HALF_W, 0.02, PITCH_LEN + 2.5], [-PITCH_HALF_W, 0.02, PITCH_LEN + 2.5]],
      '#e4ca96', '#8f6f3b', 1.8
    );

    // Subtle footmarks & pitch crack texture
    drawPoly3D([[-0.88, 0.025, 16.5], [-0.15, 0.025, 16.5], [-0.15, 0.025, 18.9], [-0.88, 0.025, 18.9]], 'rgba(115, 84, 42, 0.24)');
    drawPoly3D([[-0.5, 0.025, 4.0], [0.5, 0.025, 4.0], [0.5, 0.025, 7.0], [-0.5, 0.025, 7.0]], 'rgba(115, 84, 42, 0.15)');
    drawLine3D([-0.3, 0.026, 5.1], [0.18, 0.026, 6.4], 'rgba(110, 78, 36, 0.28)', 1.2);
    drawLine3D([0.2, 0.026, 9.2], [-0.12, 0.026, 10.6], 'rgba(110, 78, 36, 0.24)', 1.1);

    // Crisp Creases
    drawLine3D([-1.85, 0.03, 1.22], [1.85, 0.03, 1.22], '#f8fafc', 3);
    drawLine3D([-1.32, 0.03, -0.35], [1.32, 0.03, -0.35], '#f8fafc', 2.2);
    drawLine3D([-1.32, 0.03, 1.22], [-1.32, 0.03, -0.95], '#f8fafc', 2);
    drawLine3D([1.32, 0.03, 1.22], [1.32, 0.03, -0.95], '#f8fafc', 2);
    drawLine3D([-1.85, 0.03, PITCH_LEN - 1.22], [1.85, 0.03, PITCH_LEN - 1.22], '#f8fafc', 2.4);
    drawLine3D([-1.32, 0.03, PITCH_LEN], [1.32, 0.03, PITCH_LEN], '#f8fafc', 2);

    // Pitch Bounce / Aim Marker Ring
    const showMarker = screen === 'playing' && (
      (activeRole === 'bat' && (phase === 'runup' || phase === 'bowling')) ||
      (activeRole === 'bowl' && (phase === 'aim' || phase === 'meter' || phase === 'runup' || phase === 'bowling'))
    );
    if (showMarker) {
      const mx = activeRole === 'bowl' && (phase === 'aim' || phase === 'meter') ? bowlAim.x : ball.bounceX;
      const mz = activeRole === 'bowl' && (phase === 'aim' || phase === 'meter') ? bowlAim.z : ball.bounceZ;
      const pulse = 1 + Math.sin(performance.now() * 0.013) * 0.14;
      const r = 0.44 * pulse;
      const pts = [];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        pts.push([mx + Math.cos(a) * r, 0.035, mz + Math.sin(a) * r * 1.15]);
      }
      drawPoly3D(pts, `${currentDelivery.color}38`, currentDelivery.color, 2.6);
      if (activeRole === 'bowl' && (phase === 'aim' || phase === 'meter')) {
        drawLine3D([mx - 0.18, 0.04, mz], [mx + 0.18, 0.04, mz], '#fff', 1.8);
        drawLine3D([mx, 0.04, mz - 0.2], [mx, 0.04, mz + 0.2], '#fff', 1.8);
      }
    }
  }

  function drawFielders3D() {
    fielders.forEach((f) => {
      const base = project3D(f.x, 0, f.z);
      const head = project3D(f.x, 1.65, f.z);
      if (!base || !head) return;
      const h = Math.max(8, base.y - head.y);
      const w = h * 0.34;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(base.x, base.y, w * 0.85, Math.max(2, w * 0.3), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.roundRect(base.x - w / 2, base.y - h * 0.72, w, h * 0.52, 3); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(head.x, head.y, Math.max(2, w * 0.36), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath(); ctx.arc(head.x, head.y - w * 0.15, Math.max(2, w * 0.34), Math.PI, 0); ctx.fill();
    });

    // Wicketkeeper crouching behind batter's stumps!
    const wkBase = project3D(0.18, 0, -3.1);
    const wkHead = project3D(0.18, 1.15, -3.1);
    if (wkBase && wkHead) {
      const h = Math.max(10, wkBase.y - wkHead.y);
      const w = h * 0.48;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(wkBase.x, wkBase.y, w * 0.8, w * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath(); ctx.roundRect(wkBase.x - w * 0.45, wkBase.y - h * 0.72, w * 0.9, h * 0.58, 5); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(wkHead.x, wkHead.y, Math.max(3, w * 0.32), 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawStumps3D(zPos, brokenState = false) {
    if (brokenState) {
      stumps.pieces.forEach((s) => {
        const p = project3D(s.x, s.y, s.z);
        if (!p) return;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(s.rot);
        if (s.bail && stumps.zingerTimer > 0) {
          ctx.shadowColor = '#ff3b30';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#ff6b4a';
        } else {
          ctx.fillStyle = s.color;
        }
        ctx.fillRect((-s.w * p.scale) / 2, (-s.h * p.scale) / 2, Math.max(2, s.w * p.scale), Math.max(3, s.h * p.scale));
        ctx.restore();
      });
      return;
    }

    const xs = [-0.114, 0, 0.114];
    const h = 0.71;
    const sh = project3D(0.18, 0.02, zPos - 0.1);
    if (sh) {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(sh.x, sh.y, Math.max(4, sh.scale * 0.24), Math.max(2, sh.scale * 0.07), 0, 0, Math.PI * 2); ctx.fill();
    }
    xs.forEach((sx, idx) => {
      const bot = project3D(sx, 0, zPos), top = project3D(sx, h, zPos);
      if (!bot || !top) return;
      ctx.strokeStyle = idx === 1 ? '#f2d99e' : '#dcbd7c';
      ctx.lineWidth = Math.max(2, bot.scale * 0.044);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bot.x, bot.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    });
    const bailScale = project3D(0, h, zPos)?.scale || 10;
    drawLine3D([-0.125, h + 0.02, zPos], [0.125, h + 0.02, zPos], '#facc15', Math.max(2.6, bailScale * 0.038));
  }

  function drawBowler3D() {
    const pBase = project3D(-0.34, 0, bowler.z);
    const pHead = project3D(-0.34, 1.72, bowler.z);
    if (!pBase || !pHead) return;
    const h = Math.max(14, pBase.y - pHead.y);
    const w = h * 0.36;

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(pBase.x, pBase.y, w * 0.85, Math.max(2, w * 0.25), 0, 0, Math.PI * 2); ctx.fill();
    const stride = phase === 'runup' ? Math.sin(bowler.runProgress * Math.PI * 6) * w * 0.44 : 0;
    ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = Math.max(2, w * 0.28); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pBase.x - w * 0.2, pBase.y - h * 0.38); ctx.lineTo(pBase.x - w * 0.25 + stride, pBase.y);
    ctx.moveTo(pBase.x + w * 0.2, pBase.y - h * 0.38); ctx.lineTo(pBase.x + w * 0.25 - stride, pBase.y);
    ctx.stroke();

    const jGrad = ctx.createLinearGradient(pBase.x - w * 0.5, pBase.y - h * 0.78, pBase.x + w * 0.5, pBase.y - h * 0.36);
    jGrad.addColorStop(0, '#3b82f6'); jGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = jGrad;
    ctx.beginPath(); ctx.roundRect(pBase.x - w * 0.48, pBase.y - h * 0.78, w * 0.96, h * 0.42, 4); ctx.fill();
    ctx.fillStyle = '#d6a57c';
    ctx.beginPath(); ctx.arc(pHead.x, pHead.y, Math.max(3, w * 0.36), 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(pBase.x + w * 0.5, pBase.y - h * 0.72);
    ctx.rotate(phase === 'runup' ? bowler.armAngle : -0.3);
    ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = Math.max(2, w * 0.2);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.32); ctx.stroke();
    ctx.restore();
  }

  function drawBatterAndBat3D() {
    const bx = batter.shiftX - 0.52, bz = 0.55;
    const pBase = project3D(bx, 0, bz), pTop = project3D(bx, 1.72, bz);
    if (!pBase || !pTop) return;
    const h = pBase.y - pTop.y, w = h * 0.36;

    const t = batter.swinging ? Math.min(1, batter.swingTime / batter.swingDuration) : 0;
    const curve = Math.sin(t * Math.PI);
    let batRot = 0.62, bodyLean = 0, squat = 0;

    if (batter.swinging) {
      switch (batter.shotKey) {
        case 'pull': case 'hook': batRot = 0.62 - curve * 3.0; bodyLean = -0.18 * curve; break;
        case 'cut': case 'latecut': batRot = 0.62 + curve * 2.0; bodyLean = 0.14 * curve; break;
        case 'sweep': batRot = 0.62 - curve * 2.8; squat = h * 0.15 * curve; break;
        case 'reverse': batRot = 0.62 + curve * 2.6; squat = h * 0.14 * curve; break;
        case 'helicopter': batRot = 0.62 - t * Math.PI * 2.6; bodyLean = -0.08 * curve; break;
        case 'scoop': batRot = -0.45 - curve * 1.5; squat = h * 0.19 * curve; break;
        case 'slog': batRot = 0.62 - curve * 2.55; bodyLean = -0.1 * curve; break;
        case 'cover': batRot = 0.62 + curve * 1.3; bodyLean = 0.1 * curve; break;
        case 'ondrive': case 'flick': batRot = 0.62 - curve * 1.9; bodyLean = -0.08 * curve; break;
        case 'defend': batRot = 0.25 + curve * 0.22; squat = h * 0.05 * curve; break;
        default: batRot = 0.62 - curve * 2.1; break;
      }
    }

    ctx.save();
    ctx.translate(pBase.x, pBase.y + squat);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(0.08 * w, -squat + 2, w * 0.9, w * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(bodyLean);

    ctx.save();
    ctx.globalAlpha = 0.92;
    // Knee-roll pads
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-w * 0.44, -h * 0.42, w * 0.36, h * 0.42, 6);
    ctx.roundRect(w * 0.06, -h * 0.42, w * 0.36, h * 0.42, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.16)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-w * 0.42, -h * 0.24); ctx.lineTo(-w * 0.1, -h * 0.24);
    ctx.moveTo(w * 0.08, -h * 0.24); ctx.lineTo(w * 0.4, -h * 0.24); ctx.stroke();

    // Jersey with gold accent stripe
    const jersey = ctx.createLinearGradient(-w * 0.5, -h * 0.85, w * 0.5, -h * 0.4);
    jersey.addColorStop(0, '#14b8a6'); jersey.addColorStop(1, '#0c4e4a');
    ctx.fillStyle = jersey;
    ctx.beginPath(); ctx.roundRect(-w * 0.48, -h * 0.82, w * 0.96, h * 0.44, 10); ctx.fill();
    ctx.fillStyle = 'rgba(240,180,41,0.85)';
    ctx.fillRect(-w * 0.48, -h * 0.62, w * 0.96, h * 0.04);

    // Helmet & steel grille
    ctx.fillStyle = '#0d3b38';
    ctx.beginPath(); ctx.arc(0, -h * 0.92, w * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w * 0.08, -h * 0.9, w * 0.31, -0.5, 0.9); ctx.stroke();
    ctx.restore();

    // 3D Beveled Willow Bat with spine & grip
    ctx.save();
    ctx.translate(w * 0.52, -h * 0.56);
    ctx.rotate(batRot);
    if (batter.swinging) {
      const col = (SHOTS[batter.shotKey] || SHOTS.straight).color;
      ctx.strokeStyle = `${col}70`;
      ctx.lineWidth = Math.max(8, w * 0.44);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, h * 0.42, -0.5, 0.4); ctx.stroke();
    }
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-w * 0.09, 0, w * 0.18, h * 0.18);
    ctx.fillStyle = '#9c7840';
    ctx.beginPath(); ctx.roundRect(-w * 0.22 + 3, h * 0.16 + 2, w * 0.44, h * 0.46, 4); ctx.fill();
    ctx.fillStyle = '#f0d7a0'; ctx.strokeStyle = '#735327'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-w * 0.22, h * 0.16, w * 0.44, h * 0.46, 4); ctx.fill(); ctx.stroke();
    // Spine ridge & red sticker
    ctx.strokeStyle = 'rgba(130,90,40,0.35)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.18); ctx.lineTo(0, h * 0.6); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-w * 0.15, h * 0.28, w * 0.3, h * 0.06);
    ctx.restore();
    ctx.restore();
  }

  function drawBall3D() {
    if (phase !== 'bowling' && phase !== 'flight') return;
    const trailCol = phase === 'flight'
      ? (ball.hitIsSix ? 'rgba(240,180,41,' : ball.hitIsFour ? 'rgba(96,165,250,' : 'rgba(248,250,252,')
      : 'rgba(255,220,200,';

    for (let i = 1; i < ball.trail.length; i++) {
      const p1 = project3D(ball.trail[i - 1].x, ball.trail[i - 1].y, ball.trail[i - 1].z);
      const p2 = project3D(ball.trail[i].x, ball.trail[i].y, ball.trail[i].z);
      if (!p1 || !p2) continue;
      const a = i / ball.trail.length;
      ctx.strokeStyle = `${trailCol}${a * 0.74})`;
      ctx.lineWidth = Math.max(1.5, a * p2.scale * 0.095);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }

    const sh = project3D(ball.x, 0.03, ball.z);
    if (sh) {
      const sr = Math.max(3, sh.scale * 0.1 * Math.max(0.4, 1.0 - ball.y * 0.04));
      ctx.fillStyle = `rgba(0,0,0,${Math.max(0.08, 0.42 - ball.y * 0.025)})`;
      ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sr * 1.15, sr * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    }

    const p = project3D(ball.x, ball.y, ball.z);
    if (!p) return;
    const radius = Math.max(4.5, Math.min(22, p.scale * 0.092));
    const grad = ctx.createRadialGradient(p.x - radius * 0.32, p.y - radius * 0.32, radius * 0.12, p.x, p.y, radius);
    grad.addColorStop(0, '#ff8e8e'); grad.addColorStop(0.5, '#c92a2a'); grad.addColorStop(1, '#5e0e0e');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.fill();

    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ball.seamAngle);
    ctx.strokeStyle = 'rgba(255,255,250,0.92)'; ctx.lineWidth = Math.max(1, radius * 0.16);
    ctx.setLineDash([radius * 0.45, radius * 0.22]);
    ctx.beginPath(); ctx.moveTo(-radius * 0.85, 0); ctx.lineTo(radius * 0.85, 0); ctx.stroke();
    ctx.restore();
  }

  function drawParticles3D() {
    particles.forEach((pt) => {
      const p = project3D(pt.x, pt.y, pt.z);
      if (!p) return;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.5, pt.size * p.scale), 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawWagonWheelMini() {
    if (screen !== 'playing' || width < 820) return;
    const r = 44, cx = width - r - 16, cy = height - r - 72;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 20, 14, 0.78)';
    ctx.strokeStyle = 'rgba(245, 245, 240, 0.22)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(245,245,240,0.28)';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#e4ca96'; ctx.fillRect(cx - 2, cy - 6, 4, 12);
    wagonWheel.forEach((w) => {
      ctx.strokeStyle = w.color; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + w.x * (r - 4), cy - w.z * (r - 4)); ctx.stroke();
    });
    ctx.restore();
  }

  function drawSwipeOverlay() {
    if (!swipe.active || !swipe.previewShot) return;
    const shot = SHOTS[swipe.previewShot];
    const dx = swipe.currX - swipe.startX, dy = swipe.currY - swipe.startY;
    if (Math.hypot(dx, dy) < 16) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(swipe.startX, swipe.startY, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = shot.color; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(swipe.startX, swipe.startY); ctx.lineTo(swipe.currX, swipe.currY); ctx.stroke();
    const a = Math.atan2(dy, dx);
    ctx.fillStyle = shot.color;
    ctx.beginPath();
    ctx.moveTo(swipe.currX, swipe.currY);
    ctx.lineTo(swipe.currX - 14 * Math.cos(a - 0.45), swipe.currY - 14 * Math.sin(a - 0.45));
    ctx.lineTo(swipe.currX - 14 * Math.cos(a + 0.45), swipe.currY - 14 * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
    ctx.font = '800 14px "Barlow Condensed", system-ui, sans-serif';
    const tw = ctx.measureText(shot.short).width;
    ctx.fillStyle = 'rgba(9, 18, 13, 0.9)';
    ctx.beginPath(); ctx.roundRect(swipe.currX - tw / 2 - 10, swipe.currY - 34, tw + 20, 22, 11); ctx.fill();
    ctx.fillStyle = shot.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(shot.short, swipe.currX, swipe.currY - 23);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0b2416';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * 2 * shakeMag, (Math.random() - 0.5) * 2 * shakeMag);

    const safeCall = (fn) => { try { fn(); } catch (err) { console.error('Draw error:', err); } };
    safeCall(drawSkyAndStadiumBowl);
    safeCall(drawPitch3D);
    safeCall(drawFielders3D);

    if (activeRole === 'bowl' && phase !== 'flight') {
      safeCall(drawBatterAndBat3D);
      safeCall(() => drawStumps3D(-0.35, stumps.broken));
      safeCall(drawBall3D);
      safeCall(() => drawStumps3D(PITCH_LEN, false));
      safeCall(drawBowler3D);
    } else {
      safeCall(() => drawStumps3D(PITCH_LEN, false));
      safeCall(drawBowler3D);
      safeCall(drawBall3D);
      safeCall(drawBatterAndBat3D);
      safeCall(() => drawStumps3D(-0.35, stumps.broken));
    }

    safeCall(drawParticles3D);
    safeCall(drawWagonWheelMini);
    safeCall(drawSwipeOverlay);

    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor; ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, width, height); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(Math.max(0, (now - lastTime) / 1000), 0.05);
    lastTime = now;
    try { update(dt); } catch (err) { console.error('Update error:', err); }
    try { render(); } catch (err) { console.error('Render error:', err); }
  }
  requestAnimationFrame(loop);
})();
