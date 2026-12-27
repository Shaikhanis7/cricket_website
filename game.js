(() => {
  'use strict';

  // ---------- DOM References ----------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const hud = document.getElementById('hud');
  const scoreValue = document.getElementById('scoreValue');
  const oversValue = document.getElementById('oversValue');
  const bestValue = document.getElementById('bestValue');
  const modeValue = document.getElementById('modeValue');
  const deliveryTracker = document.getElementById('deliveryTracker');

  const ballInfo = document.getElementById('ballInfo');
  const ballTypeLabel = document.getElementById('ballTypeLabel');
  const ballSpeedLabel = document.getElementById('ballSpeedLabel');

  const callBanner = document.getElementById('callBanner');
  const callMain = document.getElementById('callMain');
  const callSub = document.getElementById('callSub');

  const shotControls = document.getElementById('shotControls');
  const btnPull = document.getElementById('btnPull');
  const btnDrive = document.getElementById('btnDrive');
  const btnCover = document.getElementById('btnCover');

  const startOverlay = document.getElementById('startOverlay');
  const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
  const playBtn = document.getElementById('playBtn');

  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const summaryTag = document.getElementById('summaryTag');
  const finalScore = document.getElementById('finalScore');
  const finalMeta = document.getElementById('finalMeta');
  const summaryBest = document.getElementById('summaryBest');
  const summaryFours = document.getElementById('summaryFours');
  const summarySixes = document.getElementById('summarySixes');
  const playAgainBtn = document.getElementById('playAgainBtn');
  const menuBtn = document.getElementById('menuBtn');

  const muteBtn = document.getElementById('muteBtn');
  const soundOnIcon = document.getElementById('soundOnIcon');
  const soundOffIcon = document.getElementById('soundOffIcon');
  const restartBtn = document.getElementById('restartBtn');

  // ---------- Game Config ----------
  const MODES = {
    blitz: { label: '2 OVERS', maxBalls: 12, maxWickets: 3 },
    classic: { label: '5 OVERS', maxBalls: 30, maxWickets: 5 },
    endless: { label: 'ENDLESS', maxBalls: Infinity, maxWickets: 3 },
  };

  const DELIVERIES = [
    { name: 'FAST SEAM', speedMin: 132, speedMax: 146, swing: 0.04, turn: 0, bounceZ: 0.68, bounceH: 1.0, color: '#facc15' },
    { name: 'OUTSWINGER', speedMin: 126, speedMax: 138, swing: 0.16, turn: 0.03, bounceZ: 0.72, bounceH: 0.9, color: '#fb923c' },
    { name: 'INSWINGER', speedMin: 126, speedMax: 138, swing: -0.16, turn: -0.03, bounceZ: 0.72, bounceH: 0.9, color: '#38bdf8' },
    { name: 'YORKER', speedMin: 138, speedMax: 149, swing: 0.02, turn: 0, bounceZ: 0.90, bounceH: 0.35, color: '#f87171' },
    { name: 'BOUNCER', speedMin: 134, speedMax: 145, swing: 0.02, turn: 0, bounceZ: 0.44, bounceH: 1.38, color: '#ef4444' },
    { name: 'OFF-SPIN', speedMin: 86, speedMax: 98, swing: 0.02, turn: -0.22, bounceZ: 0.66, bounceH: 1.05, color: '#a3e635' },
    { name: 'LEG-SPIN', speedMin: 84, speedMax: 96, swing: -0.02, turn: 0.22, bounceZ: 0.65, bounceH: 1.12, color: '#2dd4bf' },
  ];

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
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playNoise(duration, volume = 0.18, filterFreq = 1200) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const bufferSize = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.2, now);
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

  function sfxBatHit(quality) {
    // Authentic woody knock + crack
    if (quality === 'perfect') {
      playTone(420, 0.09, 'triangle', 0.24, 140);
      playTone(920, 0.05, 'square', 0.12, 260);
      playNoise(0.08, 0.22, 1800);
    } else if (quality === 'good') {
      playTone(320, 0.08, 'triangle', 0.18, 110);
      playNoise(0.07, 0.15, 1300);
    } else {
      playTone(210, 0.06, 'sine', 0.1, 80);
      playNoise(0.05, 0.09, 900);
    }
  }

  function sfxSwing() {
    playNoise(0.09, 0.07, 500);
  }

  function sfxWicket() {
    playTone(540, 0.14, 'square', 0.16, 180);
    setTimeout(() => playTone(680, 0.12, 'triangle', 0.14, 210), 45);
    setTimeout(() => playTone(410, 0.18, 'square', 0.11, 130), 95);
    playNoise(0.18, 0.2, 1600);
  }

  function sfxCrowd(big) {
    const dur = big ? 0.85 : 0.45;
    playNoise(dur, big ? 0.16 : 0.09, big ? 950 : 780);
    if (big) {
      setTimeout(() => playTone(523, 0.16, 'triangle', 0.08), 80);
      setTimeout(() => playTone(659, 0.18, 'triangle', 0.08), 180);
      setTimeout(() => playTone(784, 0.28, 'triangle', 0.09), 280);
    }
  }

  // ---------- High Score Storage ----------
  function getBest(modeKey) {
    try {
      return Number(localStorage.getItem(`crease_master_best_${modeKey}`) || 0);
    } catch {
      return 0;
    }
  }

  function setBest(modeKey, value) {
    try {
      localStorage.setItem(`crease_master_best_${modeKey}`, String(value));
    } catch {
      // Ignore storage errors
    }
  }

  // ---------- State ----------
  let width = 0;
  let height = 0;
  let dpr = 1;

  let selectedMode = 'blitz';
  let screen = 'menu'; // menu | playing | gameover

  let score = 0;
  let wickets = 0;
  let ballsFaced = 0;
  let fours = 0;
  let sixes = 0;
  let overHistory = [];
  let recentCalls = [];

  // Phase of a single delivery
  // runup -> bowling -> flight -> result -> next
  let phase = 'runup';
  let phaseTimer = 0;
  let currentDelivery = DELIVERIES[0];
  let currentSpeedKmh = 136;

  // Ball in pitch normalized coordinates:
  // x: lateral (-1 left/on-side, +1 right/off-side)
  // z: 0 at bowler release, 1 at batting stumps
  // y: height above pitch (0 = ground, 1 = waist/chest)
  const ball = {
    x: 0,
    y: 0.7,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    bounced: false,
    bounceX: 0,
    bounceZ: 0.7,
    targetX: 0,
    seamAngle: 0,
    trail: [],
    // Hit flight in world screen-relative oval coordinates (meters-ish)
    hitActive: false,
    hitX: 0,
    hitY: 0,
    hitZ: 0,
    hitVX: 0,
    hitVY: 0,
    hitVZ: 0,
    hitOutcome: 0,
    hitIsSix: false,
    hitIsFour: false,
    hitCaught: false,
    hitBounced: false,
    hitTimer: 0,
  };

  // Batter / swing state
  const batter = {
    swinging: false,
    swingTime: 0,
    swingDuration: 0.28,
    swingDir: 'center', // left | center | right
    loft: false,
    hasHitThisBall: false,
    shiftX: 0,
  };

  // Stumps destruction state
  const stumps = {
    broken: false,
    pieces: [],
  };

  // Bowler animation
  const bowler = {
    runProgress: 0,
    armAngle: 0,
  };

  // Effects
  let particles = [];
  let shakeTime = 0;
  let shakeMag = 0;
  let callHideTimer = 0;
  let flashAlpha = 0;
  let flashColor = '#f0b429';
  let loftHeld = false;

  // Fielders positioned around the oval (angle in radians, dist in 0..1 of boundary radius)
  const fielders = [
    { angle: -2.4, dist: 0.56, label: 'Deep Square' },
    { angle: -1.75, dist: 0.45, label: 'Mid Wicket' },
    { angle: -1.25, dist: 0.68, label: 'Long On' },
    { angle: -0.68, dist: 0.72, label: 'Long Off' },
    { angle: -0.18, dist: 0.48, label: 'Extra Cover' },
    { angle: 0.42, dist: 0.52, label: 'Point' },
    { angle: 1.05, dist: 0.66, label: 'Third Man' },
    { angle: -2.95, dist: 0.64, label: 'Fine Leg' },
  ];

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
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- Projection Helpers (Bowler-to-Batter Broadcast Perspective) ----------
  function getPitchMetrics() {
    const cx = width * 0.5;
    const horizonY = Math.max(height * 0.19, 108);
    const bottomY = height * 0.87;
    const topHalfW = Math.min(width * 0.085, 62);
    const botHalfW = Math.min(width * 0.28, 220);
    return { cx, horizonY, bottomY, topHalfW, botHalfW };
  }

  // Maps pitch (x in [-1.5..1.5], y height, z in [0..1.15]) to screen (sx, sy, scale)
  function projectPitch(x, y, z) {
    const { cx, horizonY, bottomY, topHalfW, botHalfW } = getPitchMetrics();
    // Slight perspective ease so approaching ball accelerates naturally on screen
    const p = Math.pow(Math.max(0, z), 1.48);
    const syGround = horizonY + (bottomY - horizonY) * p;
    const halfW = topHalfW + (botHalfW - topHalfW) * p;
    const scale = 0.42 + p * 0.92;
    const sx = cx + x * halfW * 0.58;
    const heightPx = y * scale * Math.min(height * 0.145, 96);
    return { x: sx, y: syGround - heightPx, groundY: syGround, scale };
  }

  // ---------- HUD Updates ----------
  function updateHUD() {
    const mode = MODES[selectedMode];
    scoreValue.textContent = `${score}/${wickets}`;
    const completedOvers = Math.floor(ballsFaced / 6);
    const remBalls = ballsFaced % 6;
    oversValue.textContent = `${completedOvers}.${remBalls}`;
    bestValue.textContent = String(Math.max(getBest(selectedMode), score));
    modeValue.textContent = mode.label;

    // Render current over tracker (last 6 balls)
    deliveryTracker.innerHTML = '';
    const chips = overHistory.slice(-6);
    chips.forEach((item) => {
      const el = document.createElement('span');
      el.className = 'ball-chip';
      if (item === 'W') {
        el.classList.add('wicket');
        el.textContent = 'W';
      } else if (item === 6) {
        el.classList.add('six');
        el.textContent = '6';
      } else if (item === 4) {
        el.classList.add('four');
        el.textContent = '4';
      } else if (item === 0) {
        el.classList.add('dot');
        el.textContent = '•';
      } else {
        el.textContent = String(item);
      }
      deliveryTracker.appendChild(el);
    });
  }

  function showCall(main, sub, variant = '') {
    callMain.textContent = main;
    callSub.textContent = sub;
    callBanner.className = `call-banner ${variant}`.trim();
    callBanner.classList.remove('hidden');
    // Restart animation cleanly
    callBanner.style.animation = 'none';
    void callBanner.offsetWidth;
    callBanner.style.animation = '';
    callHideTimer = 1.45;
  }

  // ---------- Particles & Juice ----------
  function spawnParticles(x, y, count, color, speedMin = 60, speedMax = 240, sizeMin = 2, sizeMax = 5, gravity = 320) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        gravity,
      });
    }
  }

  function triggerShake(mag, duration = 0.22) {
    shakeMag = mag;
    shakeTime = duration;
  }

  function breakStumps() {
    if (stumps.broken) return;
    stumps.broken = true;
    const base = projectPitch(0, 0, 1.02);
    stumps.pieces = [
      { x: base.x - 16, y: base.y - 38, vx: -120, vy: -240, rot: 0, vr: -9, w: 6, h: 66, color: '#e5c17d' },
      { x: base.x, y: base.y - 38, vx: 30, vy: -290, rot: 0, vr: 11, w: 6, h: 66, color: '#e5c17d' },
      { x: base.x + 16, y: base.y - 38, vx: 150, vy: -230, rot: 0, vr: 8, w: 6, h: 66, color: '#e5c17d' },
      { x: base.x - 8, y: base.y - 72, vx: -180, vy: -330, rot: 0.2, vr: -16, w: 18, h: 5, color: '#facc15' },
      { x: base.x + 8, y: base.y - 72, vx: 175, vy: -310, rot: -0.2, vr: 15, w: 18, h: 5, color: '#facc15' },
    ];
    spawnParticles(base.x, base.y - 42, 18, '#f0d9a8', 80, 260, 2, 5, 420);
  }

  // ---------- Delivery Setup ----------
  function prepareNextDelivery() {
    const mode = MODES[selectedMode];
    if (wickets >= mode.maxWickets || ballsFaced >= mode.maxBalls) {
      finishMatch();
      return;
    }

    stumps.broken = false;
    stumps.pieces = [];
    batter.swinging = false;
    batter.swingTime = 0;
    batter.hasHitThisBall = false;

    currentDelivery = DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)];
    currentSpeedKmh = Math.round(
      currentDelivery.speedMin +
        Math.random() * (currentDelivery.speedMax - currentDelivery.speedMin)
    );

    ballTypeLabel.textContent = currentDelivery.name;
    ballSpeedLabel.textContent = `${currentSpeedKmh} km/h`;
    ballInfo.classList.remove('hidden');

    // Line targeting stumps or slightly outside off/leg
    const targetX = (Math.random() - 0.5) * 0.72;
    const bounceZ = currentDelivery.bounceZ + (Math.random() - 0.5) * 0.08;
    const bounceX = targetX - currentDelivery.turn * 0.48;

    ball.x = -0.14 + (Math.random() * 0.08); // Right-arm over-the-wicket release
    ball.y = 1.15;
    ball.z = 0;
    ball.bounced = false;
    ball.bounceX = bounceX;
    ball.bounceZ = Math.min(0.92, Math.max(0.4, bounceZ));
    ball.targetX = targetX;
    ball.trail = [];
    ball.hitActive = false;
    ball.hitBounced = false;
    ball.hitTimer = 0;

    // Speed mapped to pitch z-units per second
    const travelSpeed = 0.74 + ((currentSpeedKmh - 84) / 66) * 0.58;
    ball.vz = travelSpeed;
    // Calculate initial vx & vy to hit (bounceX, 0, bounceZ) cleanly
    const tToBounce = ball.bounceZ / ball.vz;
    ball.vx = (ball.bounceX - ball.x) / tToBounce;
    ball.vy = (0 - ball.y + 0.5 * 2.55 * tToBounce * tToBounce) / tToBounce;

    bowler.runProgress = 0;
    phase = 'runup';
    phaseTimer = 0.78;
  }

  // ---------- Shot Execution ----------
  function triggerSwing(dir = 'center', loft = false) {
    if (screen !== 'playing') return;
    if (batter.swinging) return;

    batter.swinging = true;
    batter.swingTime = 0;
    batter.swingDir = dir;
    batter.loft = loft || loftHeld;
    batter.shiftX = dir === 'left' ? -0.18 : dir === 'right' ? 0.18 : 0;
    sfxSwing();

    // Flash corresponding button briefly
    const btnMap = { left: btnPull, center: btnDrive, right: btnCover };
    const btn = btnMap[dir];
    if (btn) {
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 140);
    }

    // Check immediate contact if ball is already in the hitting zone
    if (phase === 'bowling' && !batter.hasHitThisBall) {
      evaluateContact();
    }
  }

  function evaluateContact() {
    // Ideal hitting z is ~0.94 (right in front of the crease)
    const idealZ = 0.94;
    const dz = ball.z - idealZ;
    const absDz = Math.abs(dz);

    if (absDz > 0.24) return; // Swung way too early or too late

    batter.hasHitThisBall = true;
    const contactPt = projectPitch(ball.x, ball.y, ball.z);

    // Direction bonus: matching shot side to ball line gives cleaner sweet spot
    const ballSide = ball.x < -0.14 ? 'left' : ball.x > 0.14 ? 'right' : 'center';
    const sideMatch = ballSide === batter.swingDir || ballSide === 'center' || batter.swingDir === 'center';

    let timingQuality = 'edge';
    let label = 'EDGED';
    if (absDz <= 0.068 && sideMatch) {
      timingQuality = 'perfect';
      label = 'PERFECT TIMING';
    } else if (absDz <= 0.13) {
      timingQuality = 'good';
      label = dz < 0 ? 'SLIGHTLY EARLY' : 'GOOD TIMING';
    } else {
      timingQuality = 'edge';
      label = dz < 0 ? 'EARLY EDGE' : 'LATE EDGE';
    }

    // Determine shot outcome & oval trajectory
    let angle = -Math.PI / 2; // straight down the ground (upward on screen)
    if (batter.swingDir === 'left') angle = -Math.PI * 0.72 + (Math.random() - 0.5) * 0.34;
    else if (batter.swingDir === 'right') angle = -Math.PI * 0.28 + (Math.random() - 0.5) * 0.34;
    else angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.28;

    let power = 0.45;
    let outcome = 1;
    let isSix = false;
    let isFour = false;
    let caught = false;

    if (timingQuality === 'perfect') {
      if (batter.loft || Math.random() < 0.52) {
        outcome = 6;
        isSix = true;
        power = 1.18 + Math.random() * 0.16;
      } else {
        outcome = 4;
        isFour = true;
        power = 1.04 + Math.random() * 0.12;
      }
      sfxBatHit('perfect');
      triggerShake(isSix ? 10 : 6, 0.24);
      flashAlpha = isSix ? 0.24 : 0.14;
      flashColor = isSix ? '#f0b429' : '#60a5fa';
      spawnParticles(contactPt.x, contactPt.y, isSix ? 28 : 16, '#facc15', 110, 320, 2.5, 5.5, 220);
    } else if (timingQuality === 'good') {
      const r = Math.random();
      if (batter.loft && r < 0.26) {
        // Lofted mis-hit can be caught near boundary
        outcome = 0;
        caught = true;
        power = 0.78;
      } else if (r < 0.42) {
        outcome = 4;
        isFour = true;
        power = 1.02;
      } else if (r < 0.76) {
        outcome = 2;
        power = 0.74;
      } else {
        outcome = 1;
        power = 0.52;
      }
      sfxBatHit('good');
      triggerShake(4, 0.16);
      spawnParticles(contactPt.x, contactPt.y, 10, '#fff7cc', 70, 190, 2, 4, 240);
    } else {
      const r = Math.random();
      if (r < 0.28) {
        outcome = 0;
        caught = true;
        power = 0.48;
      } else if (r < 0.58) {
        outcome = 1;
        power = 0.46;
      } else {
        outcome = 0;
        power = 0.3;
      }
      sfxBatHit('edge');
      spawnParticles(contactPt.x, contactPt.y, 6, '#f5f5f0', 40, 130, 1.5, 3, 280);
    }

    // Launch ball into outfield tracking view
    ball.hitActive = true;
    ball.hitX = 0;
    ball.hitY = 0;
    ball.hitZ = 0.08;
    const speedOut = power * 0.96;
    ball.hitVX = Math.cos(angle) * speedOut;
    ball.hitVY = Math.sin(angle) * speedOut;
    ball.hitVZ = isSix ? 0.92 : caught ? 0.68 : isFour ? 0.32 : 0.24;
    ball.hitOutcome = outcome;
    ball.hitIsSix = isSix;
    ball.hitIsFour = isFour;
    ball.hitCaught = caught;
    ball.hitBounced = false;
    ball.hitTimer = 0;
    ball.trail = [];

    phase = 'flight';
    phaseTimer = 0;
    ballInfo.classList.add('hidden');

    if (caught) {
      wickets += 1;
      ballsFaced += 1;
      overHistory.push('W');
      sfxCrowd(false);
      showCall('CAUGHT!', label, 'wicket');
    } else if (isSix) {
      score += 6;
      sixes += 1;
      ballsFaced += 1;
      overHistory.push(6);
      sfxCrowd(true);
      showCall('SIX!', label, 'six');
    } else if (isFour) {
      score += 4;
      fours += 1;
      ballsFaced += 1;
      overHistory.push(4);
      sfxCrowd(true);
      showCall('FOUR!', label, 'four');
    } else if (outcome > 0) {
      score += outcome;
      ballsFaced += 1;
      overHistory.push(outcome);
      showCall(outcome === 1 ? '1 RUN' : `${outcome} RUNS`, label);
    } else {
      ballsFaced += 1;
      overHistory.push(0);
      showCall('DOT BALL', label);
    }

    if (score > getBest(selectedMode)) {
      setBest(selectedMode, score);
    }
    updateHUD();
  }

  function handleMissedBall() {
    ballsFaced += 1;
    // Check if the ball line hits the stumps ([-0.24..0.24] and reasonable height)
    const hitStumps = Math.abs(ball.x) <= 0.28 && ball.y <= 0.95;
    if (hitStumps) {
      wickets += 1;
      overHistory.push('W');
      breakStumps();
      sfxWicket();
      triggerShake(12, 0.3);
      flashAlpha = 0.25;
      flashColor = '#ef4444';
      showCall('BOWLED!', 'TIMBER!', 'wicket');
    } else {
      overHistory.push(0);
      showCall('DOT BALL', 'MISSED');
    }

    ballInfo.classList.add('hidden');
    updateHUD();
    phase = 'result';
    phaseTimer = 1.25;
  }

  // ---------- Match Flow ----------
  function startMatch(modeKey = selectedMode) {
    selectedMode = modeKey;
    screen = 'playing';
    score = 0;
    wickets = 0;
    ballsFaced = 0;
    fours = 0;
    sixes = 0;
    overHistory = [];
    particles = [];
    recentCalls = [];
    callHideTimer = 0;
    callBanner.classList.add('hidden');
    startOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    shotControls.classList.remove('hidden');
    updateHUD();
    prepareNextDelivery();
  }

  function finishMatch() {
    screen = 'gameover';
    const best = Math.max(getBest(selectedMode), score);
    setBest(selectedMode, best);

    const sr = ballsFaced > 0 ? ((score / ballsFaced) * 100).toFixed(1) : '0.0';
    const completedOvers = Math.floor(ballsFaced / 6);
    const remBalls = ballsFaced % 6;

    summaryTag.textContent = wickets >= MODES[selectedMode].maxWickets ? 'ALL OUT' : 'INNINGS COMPLETE';
    finalScore.textContent = `${score}/${wickets}`;
    finalMeta.textContent = `${completedOvers}.${remBalls} Overs · Strike Rate ${sr}`;
    summaryBest.textContent = String(best);
    summaryFours.textContent = String(fours);
    summarySixes.textContent = String(sixes);

    ballInfo.classList.add('hidden');
    shotControls.classList.add('hidden');
    callBanner.classList.add('hidden');
    gameOverOverlay.classList.remove('hidden');
  }

  // ---------- Input Handlers ----------
  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      modeButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedMode = btn.dataset.mode;
    });
  });

  playBtn.addEventListener('click', () => {
    ensureAudio();
    startMatch(selectedMode);
  });

  playAgainBtn.addEventListener('click', () => {
    ensureAudio();
    startMatch(selectedMode);
  });

  menuBtn.addEventListener('click', () => {
    screen = 'menu';
    gameOverOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    ballInfo.classList.add('hidden');
    shotControls.classList.add('hidden');
    startOverlay.classList.remove('hidden');
  });

  restartBtn.addEventListener('click', () => {
    if (screen === 'playing') startMatch(selectedMode);
  });

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    soundOnIcon.classList.toggle('hidden', muted);
    soundOffIcon.classList.toggle('hidden', !muted);
  });

  btnPull.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    triggerSwing('left', false);
  });
  btnDrive.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    triggerSwing('center', false);
  });
  btnCover.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    ensureAudio();
    triggerSwing('right', false);
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (screen !== 'playing') return;
    ensureAudio();
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.34) triggerSwing('left', false);
    else if (relX > 0.66) triggerSwing('right', false);
    else triggerSwing('center', false);
  });

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.key === 'Shift') {
      loftHeld = true;
      return;
    }
    if (screen === 'menu' && (e.code === 'Space' || e.code === 'Enter')) {
      ensureAudio();
      startMatch(selectedMode);
      return;
    }
    if (screen !== 'playing') return;
    if (e.repeat) return;

    ensureAudio();
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyS') {
      triggerSwing('center', loftHeld);
    } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      triggerSwing('left', loftHeld);
    } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      triggerSwing('right', loftHeld);
    } else if (e.code === 'KeyW') {
      triggerSwing('center', true);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') loftHeld = false;
  });

  // ---------- Update Loop ----------
  let lastTime = performance.now();

  function update(dt) {
    // Banner fade timer
    if (callHideTimer > 0) {
      callHideTimer -= dt;
      if (callHideTimer <= 0) {
        callBanner.classList.add('hidden');
      }
    }

    // Screen flash
    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 0.65);
    }

    // Shake
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Broken stumps physics
    if (stumps.broken) {
      stumps.pieces.forEach((s) => {
        s.vy += 820 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vr * dt;
      });
    }

    // Batter swing animation
    if (batter.swinging) {
      batter.swingTime += dt;
      // Allow late-frame contact right inside the swing window
      if (phase === 'bowling' && !batter.hasHitThisBall && batter.swingTime < 0.14) {
        evaluateContact();
      }
      if (batter.swingTime >= batter.swingDuration) {
        batter.swinging = false;
        batter.shiftX = 0;
      }
    }

    if (screen !== 'playing') return;

    if (phase === 'runup') {
      phaseTimer -= dt;
      bowler.runProgress = Math.min(1, 1 - phaseTimer / 0.78);
      bowler.armAngle = bowler.runProgress * Math.PI * 1.4;
      if (phaseTimer <= 0) {
        phase = 'bowling';
      }
    } else if (phase === 'bowling') {
      ball.seamAngle += dt * 16;
      ball.z += ball.vz * dt;
      // Apply subtle swing before bounce, turn after bounce
      if (!ball.bounced) {
        ball.vx += currentDelivery.swing * dt * 0.45;
      } else {
        ball.vx += currentDelivery.turn * dt * 0.65;
      }
      ball.vy -= 2.55 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.y <= 0 && !ball.bounced) {
        ball.y = 0;
        ball.bounced = true;
        ball.vy = Math.abs(ball.vy) * 0.56 * currentDelivery.bounceH + 0.34;
        // Sharp spin deviation on bounce
        ball.vx += currentDelivery.turn * 0.42;
        sfxBounce();
        const pt = projectPitch(ball.x, 0, ball.z);
        spawnParticles(pt.x, pt.y, 7, '#e2c997', 25, 85, 1.5, 3.2, 180);
      }

      const proj = projectPitch(ball.x, ball.y, ball.z);
      ball.trail.push({ x: proj.x, y: proj.y, life: 0.22 });
      if (ball.trail.length > 14) ball.trail.shift();

      if (ball.z >= 1.03 && !batter.hasHitThisBall) {
        handleMissedBall();
      }
    } else if (phase === 'flight') {
      ball.hitTimer += dt;
      ball.hitX += ball.hitVX * dt;
      ball.hitY += ball.hitVY * dt;
      ball.hitVZ -= 1.05 * dt;
      ball.hitZ += ball.hitVZ * dt;
      if (ball.hitZ <= 0) {
        ball.hitZ = 0;
        ball.hitBounced = true;
        ball.hitVZ = Math.abs(ball.hitVZ) * 0.36;
        ball.hitVX *= 0.88;
        ball.hitVY *= 0.88;
      }
      if (ball.hitTimer >= 1.65) {
        prepareNextDelivery();
      }
    } else if (phase === 'result') {
      phaseTimer -= dt;
      if (phaseTimer <= 0) {
        prepareNextDelivery();
      }
    }

    // Fade trail
    for (let i = ball.trail.length - 1; i >= 0; i--) {
      ball.trail[i].life -= dt;
      if (ball.trail[i].life <= 0) ball.trail.splice(i, 1);
    }
  }

  // ---------- Rendering ----------
  function drawStadiumBackground() {
    // Rich sky gradient at top
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.28);
    skyGrad.addColorStop(0, '#0f2b3a');
    skyGrad.addColorStop(0.55, '#1e5266');
    skyGrad.addColorStop(1, '#2b6f5c');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height * 0.32);

    // Distant crowd stands
    const standY = Math.max(height * 0.145, 76);
    ctx.fillStyle = '#0d1f18';
    ctx.fillRect(0, standY - 26, width, 54);

    // Subtle crowd texture lights
    ctx.fillStyle = 'rgba(245, 240, 220, 0.08)';
    for (let i = 0; i < Math.ceil(width / 16); i++) {
      const cx = i * 16 + ((i % 3) * 3);
      const cy = standY - 16 + ((i * 7) % 24);
      ctx.fillRect(cx, cy, 4, 4);
    }

    // White sightscreen right behind bowler's arm
    const ssW = Math.min(width * 0.24, 210);
    const ssH = 44;
    ctx.fillStyle = '#e7ebe8';
    ctx.fillRect(width * 0.5 - ssW * 0.5, standY - 18, ssW, ssH);
    ctx.strokeStyle = '#9aa89e';
    ctx.lineWidth = 2;
    ctx.strokeRect(width * 0.5 - ssW * 0.5, standY - 18, ssW, ssH);

    // Floodlight towers
    const drawTower = (tx) => {
      ctx.fillStyle = 'rgba(255, 250, 220, 0.9)';
      ctx.fillRect(tx - 16, standY - 68, 32, 10);
      const glow = ctx.createRadialGradient(tx, standY - 63, 4, tx, standY - 63, 90);
      glow.addColorStop(0, 'rgba(255, 248, 200, 0.34)');
      glow.addColorStop(1, 'rgba(255, 248, 200, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tx, standY - 63, 90, 0, Math.PI * 2);
      ctx.fill();
    };
    drawTower(width * 0.14);
    drawTower(width * 0.86);

    // Lush mowed-stripe outfield grass
    const grassTop = Math.max(height * 0.19, 108);
    const turfGrad = ctx.createLinearGradient(0, grassTop, 0, height);
    turfGrad.addColorStop(0, '#18542f');
    turfGrad.addColorStop(0.5, '#1d6538');
    turfGrad.addColorStop(1, '#124023');
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, grassTop, width, height - grassTop);

    // Horizontal mowing stripes
    const stripes = 10;
    for (let i = 0; i < stripes; i++) {
      if (i % 2 === 0) continue;
      const y1 = grassTop + ((height - grassTop) * Math.pow(i / stripes, 1.3));
      const y2 = grassTop + ((height - grassTop) * Math.pow((i + 1) / stripes, 1.3));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.fillRect(0, y1, width, y2 - y1);
    }

    // Boundary rope curve in the background
    ctx.strokeStyle = 'rgba(245, 245, 240, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(width * 0.5, grassTop + 2, width * 0.58, 16, 0, 0, Math.PI);
    ctx.stroke();
  }

  function drawPitch() {
    const { cx, horizonY, bottomY, topHalfW, botHalfW } = getPitchMetrics();
    const extendBot = height + 30;
    const extFactor = (extendBot - horizonY) / (bottomY - horizonY);
    const extBotHalfW = topHalfW + (botHalfW - topHalfW) * extFactor;

    // Clay pitch trapezoid
    const pitchGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    pitchGrad.addColorStop(0, '#b5945e');
    pitchGrad.addColorStop(0.35, '#d5b986');
    pitchGrad.addColorStop(1, '#dfc799');
    ctx.fillStyle = pitchGrad;
    ctx.beginPath();
    ctx.moveTo(cx - topHalfW, horizonY);
    ctx.lineTo(cx + topHalfW, horizonY);
    ctx.lineTo(cx + extBotHalfW, extendBot);
    ctx.lineTo(cx - extBotHalfW, extendBot);
    ctx.closePath();
    ctx.fill();

    // Subtle pitch edge border
    ctx.strokeStyle = 'rgba(110, 82, 42, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crease lines (bowler end & batter popping crease)
    ctx.strokeStyle = 'rgba(250, 250, 246, 0.88)';
    ctx.lineWidth = 3;

    // Far bowling crease
    const farLeft = projectPitch(-1.1, 0, 0.06);
    const farRight = projectPitch(1.1, 0, 0.06);
    ctx.beginPath();
    ctx.moveTo(farLeft.x, farLeft.y);
    ctx.lineTo(farRight.x, farRight.y);
    ctx.stroke();

    // Batter popping crease
    const popLeft = projectPitch(-1.25, 0, 0.90);
    const popRight = projectPitch(1.25, 0, 0.90);
    ctx.beginPath();
    ctx.moveTo(popLeft.x, popLeft.y);
    ctx.lineTo(popRight.x, popRight.y);
    ctx.stroke();

    // Batter return creases
    const retLTop = projectPitch(-0.82, 0, 0.90);
    const retLBot = projectPitch(-0.82, 0, 1.07);
    const retRTop = projectPitch(0.82, 0, 0.90);
    const retRBot = projectPitch(0.82, 0, 1.07);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(retLTop.x, retLTop.y);
    ctx.lineTo(retLBot.x, retLBot.y);
    ctx.moveTo(retRTop.x, retRTop.y);
    ctx.lineTo(retRBot.x, retRBot.y);
    ctx.stroke();

    // Pitch bounce marker (shows player where the ball will pitch!)
    if (screen === 'playing' && (phase === 'runup' || phase === 'bowling')) {
      const m = projectPitch(ball.bounceX, 0, ball.bounceZ);
      const pulse = 1 + Math.sin(performance.now() * 0.012) * 0.14;
      const rx = 18 * m.scale * pulse;
      const ry = 7 * m.scale * pulse;
      ctx.save();
      ctx.strokeStyle = currentDelivery.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `${currentDelivery.color}33`;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawStumps(z, brokenState = false) {
    if (brokenState) {
      stumps.pieces.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        ctx.restore();
      });
      return;
    }

    const center = projectPitch(0, 0, z);
    const stumpH = (z > 0.5 ? 68 : 26) * center.scale;
    const stumpW = Math.max(2.5, (z > 0.5 ? 6.5 : 3) * center.scale);
    const gap = (z > 0.5 ? 16 : 7.5) * center.scale;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(center.x + 6 * center.scale, center.y, gap * 1.4, 4 * center.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3 stumps
    for (let i = -1; i <= 1; i++) {
      const sx = center.x + i * gap;
      ctx.fillStyle = i === 0 ? '#ebd094' : '#dfc07c';
      ctx.strokeStyle = '#735327';
      ctx.lineWidth = 1;
      ctx.fillRect(sx - stumpW / 2, center.y - stumpH, stumpW, stumpH);
      ctx.strokeRect(sx - stumpW / 2, center.y - stumpH, stumpW, stumpH);
    }

    // Bails
    ctx.fillStyle = '#facc15';
    ctx.fillRect(center.x - gap - stumpW * 0.3, center.y - stumpH - 3.5 * center.scale, gap * 2 + stumpW * 0.6, 3.5 * center.scale);
  }

  function drawBowler() {
    const startZ = -0.05;
    const z = phase === 'runup' ? startZ + bowler.runProgress * 0.11 : 0.06;
    const p = projectPitch(-0.18, 0, Math.max(0.01, z));
    const s = p.scale * 1.15;

    ctx.save();
    ctx.translate(p.x, p.y);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 6 * s;
    ctx.lineCap = 'round';
    const stride = phase === 'runup' ? Math.sin(bowler.runProgress * Math.PI * 6) * 7 * s : 2 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s, -22 * s);
    ctx.lineTo(-5 * s + stride, -2 * s);
    ctx.moveTo(4 * s, -22 * s);
    ctx.lineTo(5 * s - stride, -2 * s);
    ctx.stroke();

    // Torso (Jersey)
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.roundRect(-10 * s, -48 * s, 20 * s, 27 * s, 6 * s);
    ctx.fill();

    // Head
    ctx.fillStyle = '#d6a57c';
    ctx.beginPath();
    ctx.arc(0, -56 * s, 7.5 * s, 0, Math.PI * 2);
    ctx.fill();

    // Bowling arm rotating over
    ctx.save();
    ctx.translate(10 * s, -44 * s);
    const armA = phase === 'runup' ? bowler.armAngle : -Math.PI * 0.15;
    ctx.rotate(armA);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22 * s);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawBatterAndBat() {
    const p = projectPitch(batter.shiftX, 0, 0.96);
    const s = Math.min(width / 900, 1.08) * 1.15;

    ctx.save();
    ctx.translate(p.x - 42 * s, p.y + 8 * s);

    // Bat swing progress (0 -> 1)
    let batAngle = 0.55; // Ready stance
    if (batter.swinging) {
      const t = batter.swingTime / batter.swingDuration;
      const swingCurve = Math.sin(Math.min(1, t) * Math.PI);
      if (batter.swingDir === 'left') batAngle = 0.55 - swingCurve * 2.55;
      else if (batter.swingDir === 'right') batAngle = 0.55 + swingCurve * 1.65;
      else batAngle = 0.55 - swingCurve * 2.05;
    }

    // Silhouette / stylized batter pads & body (semi-transparent from behind so player always sees ball)
    ctx.save();
    ctx.globalAlpha = 0.88;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(6 * s, 6 * s, 30 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pads
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-14 * s, -48 * s, 14 * s, 50 * s, 6 * s);
    ctx.roundRect(4 * s, -48 * s, 14 * s, 50 * s, 6 * s);
    ctx.fill();

    // Torso
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.roundRect(-18 * s, -96 * s, 40 * s, 52 * s, 10 * s);
    ctx.fill();

    // Helmet
    ctx.fillStyle = '#0f3f3c';
    ctx.beginPath();
    ctx.arc(2 * s, -110 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.arc(6 * s, -108 * s, 12 * s, -0.5, 0.9);
    ctx.stroke();
    ctx.restore();

    // Willow Bat
    ctx.save();
    ctx.translate(22 * s, -60 * s);
    ctx.rotate(batAngle);

    // Swing motion arc trail
    if (batter.swinging) {
      ctx.save();
      ctx.strokeStyle = 'rgba(240, 180, 41, 0.36)';
      ctx.lineWidth = 18 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 62 * s, -0.45, 0.35);
      ctx.stroke();
      ctx.restore();
    }

    // Handle
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-3.5 * s, 0, 7 * s, 24 * s);
    // Blade (English willow)
    ctx.fillStyle = '#e7c98f';
    ctx.strokeStyle = '#735327';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.roundRect(-9.5 * s, 22 * s, 19 * s, 60 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
    // Sweet spot grip sticker
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-6 * s, 32 * s, 12 * s, 8 * s);
    ctx.restore();

    ctx.restore();
  }

  function drawBall() {
    if (phase !== 'bowling') return;

    // Motion trail
    for (let i = 0; i < ball.trail.length; i++) {
      const tr = ball.trail[i];
      const alpha = (i / ball.trail.length) * 0.4;
      const r = 3 + (i / ball.trail.length) * 6;
      ctx.fillStyle = `rgba(255, 220, 210, ${alpha})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const p = projectPitch(ball.x, ball.y, ball.z);
    const radius = Math.max(4.5, 9.5 * p.scale);

    // Ground shadow
    const shadowAlpha = Math.max(0.12, 0.38 - ball.y * 0.18);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.groundY, radius * 1.05, radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Red leather ball
    const bGrad = ctx.createRadialGradient(p.x - radius * 0.3, p.y - radius * 0.3, radius * 0.15, p.x, p.y, radius);
    bGrad.addColorStop(0, '#ff6b6b');
    bGrad.addColorStop(0.55, '#c92a2a');
    bGrad.addColorStop(1, '#6e1010');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Rotating white seam
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ball.seamAngle);
    ctx.strokeStyle = 'rgba(255, 255, 250, 0.9)';
    ctx.lineWidth = Math.max(1, radius * 0.16);
    ctx.setLineDash([radius * 0.45, radius * 0.25]);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.85, 0);
    ctx.lineTo(radius * 0.85, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawOutfieldShotTracking() {
    // Top-down oval radar view showing the hit soaring over the boundary!
    const ovalCX = width * 0.5;
    const ovalCY = height * 0.52;
    const ovalR = Math.min(width, height) * 0.39;

    // Deep turf background
    ctx.fillStyle = '#0f361e';
    ctx.fillRect(0, 0, width, height);

    // Outfield oval
    const g = ctx.createRadialGradient(ovalCX, ovalCY, ovalR * 0.1, ovalCX, ovalCY, ovalR * 1.1);
    g.addColorStop(0, '#237541');
    g.addColorStop(0.75, '#195c32');
    g.addColorStop(1, '#114223');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ovalCX, ovalCY, ovalR, 0, Math.PI * 2);
    ctx.fill();

    // Boundary rope
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ovalCX, ovalCY, ovalR - 2, 0, Math.PI * 2);
    ctx.stroke();

    // 30-yard inner circle
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ovalCX, ovalCY, ovalR * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Center pitch strip
    ctx.fillStyle = '#d5b986';
    ctx.fillRect(ovalCX - 8, ovalCY - 28, 16, 56);

    // Fielders
    fielders.forEach((f) => {
      const fx = ovalCX + Math.cos(f.angle) * ovalR * f.dist;
      const fy = ovalCY + Math.sin(f.angle) * ovalR * f.dist;
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Ball position in oval
    const bx = ovalCX + ball.hitX * ovalR;
    const by = ovalCY + ball.hitY * ovalR;
    ball.trail.push({ x: bx, y: by - ball.hitZ * 42, life: 0.65 });
    if (ball.trail.length > 32) ball.trail.shift();

    // Ball trail arc
    for (let i = 1; i < ball.trail.length; i++) {
      const a = i / ball.trail.length;
      ctx.strokeStyle = ball.hitIsSix
        ? `rgba(240, 180, 41, ${a * 0.85})`
        : ball.hitIsFour
        ? `rgba(96, 165, 250, ${a * 0.85})`
        : `rgba(248, 250, 252, ${a * 0.65})`;
      ctx.lineWidth = 2 + a * 5;
      ctx.beginPath();
      ctx.moveTo(ball.trail[i - 1].x, ball.trail[i - 1].y);
      ctx.lineTo(ball.trail[i].x, ball.trail[i].y);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();

    // Elevated ball
    const r = 6 + ball.hitZ * 10;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by - ball.hitZ * 42, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawParticles() {
    particles.forEach((p) => {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * 2 * shakeMag;
      const sy = (Math.random() - 0.5) * 2 * shakeMag;
      ctx.translate(sx, sy);
    }

    if (phase === 'flight' && screen === 'playing') {
      drawOutfieldShotTracking();
    } else {
      drawStadiumBackground();
      drawPitch();
      drawStumps(0.06, false);
      drawBowler();
      drawBall();
      drawBatterAndBat();
      drawStumps(1.02, stumps.broken);
    }

    drawParticles();

    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // ---------- Main Loop ----------
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
