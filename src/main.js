import { SpaceBackground } from './spaceBackground.js';
import { CometRider } from './comet.js';
import { SampleManager } from './samples.js';
import { Level1Training } from './level1.js';
import { ObstacleManager } from './obstacles.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');

const titleOverlay = document.getElementById('title-overlay');
const hudOverlay = document.getElementById('hud-overlay');
const controlsHint = document.getElementById('controls-hint');
const boostBarFill = document.getElementById('boost-bar-fill');
const samplesStat = document.getElementById('samples-stat');
const samplesValue = document.getElementById('samples-value');
const cryoCount = document.getElementById('cryo-count');
const nebulaCount = document.getElementById('nebula-count');
const solarCount = document.getElementById('solar-count');
const bioCount = document.getElementById('bio-count');
const chronoCount = document.getElementById('chrono-count');
const quantumCount = document.getElementById('quantum-count');
const scoreValue = document.getElementById('score-value');
const integrityValue = document.getElementById('integrity-value');
const timerStat = document.getElementById('timer-stat');
const timerValue = document.getElementById('timer-value');
const launchBtn = document.getElementById('launch-btn');
const launchL2Btn = document.getElementById('launch-l2-btn');
const launchL3Btn = document.getElementById('launch-l3-btn');
const soundBtn = document.getElementById('sound-btn');
const hudRestartBtn = document.getElementById('hud-restart-btn');
const menuBtn = document.getElementById('menu-btn');
const touchBoostBtn = document.getElementById('touch-boost-btn');
const levelPill = document.getElementById('level-pill');
const objectiveCard = document.getElementById('objective-card');
const objectiveCount = document.getElementById('objective-count');
const objectiveBarFill = document.getElementById('objective-bar-fill');
const levelCompleteOverlay = document.getElementById('level-complete-overlay');
const completeBadge = document.getElementById('complete-badge');
const completeTitle = document.getElementById('complete-title');
const completeSubtitle = document.getElementById('complete-subtitle');
const completeSummary = document.getElementById('complete-summary');
const completeSamples = document.getElementById('complete-samples');
const completeScore = document.getElementById('complete-score');
const nextLevelBtn = document.getElementById('next-level-btn');
const continueBtn = document.getElementById('continue-btn');
const replayBtn = document.getElementById('replay-btn');
const completeMenuBtn = document.getElementById('complete-menu-btn');
const gameOverOverlay = document.getElementById('game-over-overlay');
const gameoverBadge = document.getElementById('gameover-badge');
const gameoverTitle = document.getElementById('gameover-title');
const gameoverSubtitle = document.getElementById('gameover-subtitle');
const gameoverLevel = document.getElementById('gameover-level');
const gameoverProgress = document.getElementById('gameover-progress');
const gameoverPoints = document.getElementById('gameover-points');
const gameoverSummary = document.getElementById('gameover-summary');
const retryL2Btn = document.getElementById('retry-l2-btn');
const gameoverMenuBtn = document.getElementById('gameover-menu-btn');
const tutorialBanner = document.getElementById('tutorial-banner');
const tutorialStepLabel = document.getElementById('tutorial-step-label');
const tutorialText = document.getElementById('tutorial-text');
const successToast = document.getElementById('success-toast');
const successToastText = document.getElementById('success-toast-text');

let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let isPlaying = false;
let isPausedModal = false;
let isGameOver = false;
let currentLevel = 1; // 1 = Training, 2 = Obstacle Sector
let halfwayNotified = false;
let toastTimer = null;

const background = new SpaceBackground(width, height);
const comet = new CometRider(width, height);
const sampleManager = new SampleManager(width, height);
const level1 = new Level1Training(width, height);
const obstacleManager = new ObstacleManager(width, height);
const sound = new SoundEngine();

let hitFlash = 0;
const warpLines = [];
const celebrationParticles = [];

sampleManager.onCollect = (typeId) => sound.playSampleCollect(typeId);
comet.onBoostStart = () => sound.playBoostStart();
level1.onShieldBounce = () => sound.playShieldBounce();
obstacleManager.onHit = () => {
  hitFlash = 0.85;
  sound.playHit();
};

const keys = new Set();
const pointer = {
  active: false,
  id: null,
  x: 0,
  y: 0,
};
let touchBoostActive = false;

function handleResize() {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  background.resize(width, height);
  comet.resize(width, height);
  sampleManager.resize(width, height);
  level1.resize(width, height);
  obstacleManager.resize(width, height);
}

function showSuccessToast(message, durationMs = 2400) {
  if (!successToast || !successToastText) return;
  successToastText.textContent = message;
  successToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    successToast.classList.add('hidden');
  }, durationMs);
}

function enterSpaceView(level = 1) {
  sound.unlockAndStartMusic();
  sound.playUiClick();
  currentLevel = level;
  isPlaying = true;
  isPausedModal = false;
  isGameOver = false;
  halfwayNotified = false;
  if (successToast) successToast.classList.add('hidden');
  sampleManager.reset();
  level1.reset();
  obstacleManager.reset(level);
  comet.setMode('playing');
  comet.setSpeedProfile(level === 3 ? 'hyper' : 'normal');
  titleOverlay.classList.remove('visible');
  levelCompleteOverlay.classList.remove('visible');
  gameOverOverlay.classList.remove('visible');
  hudOverlay.classList.remove('hidden');
  controlsHint.classList.remove('hidden');
  touchBoostBtn.classList.remove('hidden');
  if (timerStat) {
    timerStat.classList.toggle('hidden-stat', level !== 3);
  }
}

function returnToMenu() {
  isPlaying = false;
  isPausedModal = false;
  isGameOver = false;
  keys.clear();
  pointer.active = false;
  pointer.id = null;
  touchBoostActive = false;
  touchBoostBtn.classList.remove('active');

  sampleManager.reset();
  level1.reset();
  obstacleManager.reset();
  comet.setMode('menu');
  hudOverlay.classList.add('hidden');
  controlsHint.classList.add('hidden');
  touchBoostBtn.classList.add('hidden');
  tutorialBanner.classList.add('hidden');
  if (successToast) successToast.classList.add('hidden');
  levelCompleteOverlay.classList.remove('visible');
  gameOverOverlay.classList.remove('visible');
  titleOverlay.classList.add('visible');
}

function renderSampleSummaryInto(container) {
  if (!container) return;
  const meta = [
    { id: 'cryo', label: 'Cryo', color: '#67e8f9' },
    { id: 'nebula', label: 'Nebula', color: '#e879f9' },
    { id: 'solar', label: 'Solar', color: '#fb923c' },
    { id: 'bio', label: 'Bio', color: '#4ade80' },
    { id: 'chrono', label: 'Chrono', color: '#93c5fd' },
    { id: 'quantum', label: 'Quantum', color: '#fde047' },
  ];
  container.innerHTML = meta
    .filter((m) => (sampleManager.countsByType[m.id] || 0) > 0)
    .map(
      (m) =>
        `<span class="summary-chip"><i class="sb-dot" style="background:${m.color}"></i>${m.label}: <strong>${sampleManager.countsByType[m.id]}</strong></span>`
    )
    .join('');
}

function showLevelComplete() {
  isPausedModal = true;
  keys.clear();
  pointer.active = false;
  touchBoostActive = false;
  touchBoostBtn.classList.remove('active');

  sound.playLevelComplete();
  const goal = currentLevel === 1 ? level1.targetSamples : obstacleManager.targetSamples;
  showSuccessToast(`OBJECTIVE COMPLETE! ALL ${goal} SAMPLES COLLECTED!`, 3000);
  renderSampleSummaryInto(completeSummary);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const sp = 120 + Math.random() * 220;
    const colors = ['#67e8f9', '#e879f9', '#fde047', '#4ade80'];
    celebrationParticles.push({
      x: comet.x,
      y: comet.y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      r: 2 + Math.random() * 3,
      color: colors[i % colors.length],
      life: 0,
      maxLife: 0.7 + Math.random() * 0.6,
    });
  }

  if (currentLevel === 1) {
    completeBadge.textContent = 'LEVEL 1 CLEARED • NO TIME PRESSURE';
    completeTitle.textContent = 'ORBITAL TRAINING COMPLETE';
    completeSubtitle.innerHTML =
      `Great flying, Rider! You mastered 4-way comet control and collected ` +
      `<strong>${sampleManager.collectedCount}</strong> scientific samples (<strong>${sampleManager.score}</strong> pts).`;
    nextLevelBtn.style.display = '';
    nextLevelBtn.textContent = 'Next: Level 2';
    replayBtn.textContent = 'Restart Level 1';
  } else if (currentLevel === 2) {
    completeBadge.textContent = 'LEVEL 2 CLEARED • ASTEROID SECTOR';
    completeTitle.textContent = 'ASTEROID SECTOR CONQUERED';
    completeSubtitle.innerHTML =
      `Incredible piloting! You dodged moving blockers and harvested ` +
      `<strong>${sampleManager.collectedCount}</strong> samples (<strong>${sampleManager.score}</strong> pts) with ` +
      `<strong>${obstacleManager.integrity}%</strong> integrity remaining.`;
    nextLevelBtn.style.display = '';
    nextLevelBtn.textContent = 'Next: Level 3 (Hyper)';
    replayBtn.textContent = 'Restart Level 2';
  } else {
    completeBadge.textContent = 'LEVEL 3 CLEARED • HYPER-VELOCITY';
    completeTitle.textContent = 'GAUNTLET MASTERED!';
    const timeLeft = Math.ceil(obstacleManager.timeRemaining || 0);
    completeSubtitle.innerHTML =
      `Lightning reflexes! You collected <strong>${sampleManager.collectedCount}</strong> samples ` +
      `(<strong>${sampleManager.score}</strong> pts) with <strong>${timeLeft}s</strong> to spare!`;
    nextLevelBtn.style.display = 'none';
    replayBtn.textContent = 'Restart Level 3';
  }

  levelCompleteOverlay.classList.add('visible');
}

function showGameOver(reason = 'integrity') {
  sound.playGameOver();
  isPausedModal = true;
  isGameOver = true;
  keys.clear();
  pointer.active = false;
  touchBoostActive = false;
  touchBoostBtn.classList.remove('active');

  hudOverlay.classList.add('hidden');
  controlsHint.classList.add('hidden');
  touchBoostBtn.classList.add('hidden');
  if (successToast) successToast.classList.add('hidden');

  if (reason === 'timeout') {
    gameoverBadge.textContent = 'MISSION TIMER EXPIRED';
    gameoverTitle.textContent = 'OUT OF TIME';
    gameoverSubtitle.innerHTML =
      `The hyper-drive window closed before you finished the sample objective.`;
  } else {
    gameoverBadge.textContent = 'COMET INTEGRITY DEPLETED';
    gameoverTitle.textContent = 'HULL BREACHED';
    gameoverSubtitle.innerHTML =
      `Space debris overwhelmed your comet before the mission could be completed.`;
  }

  if (gameoverLevel) gameoverLevel.textContent = `LVL ${currentLevel}`;
  if (gameoverProgress) {
    gameoverProgress.textContent = `${sampleManager.collectedCount} / ${obstacleManager.targetSamples}`;
  }
  if (gameoverPoints) gameoverPoints.textContent = String(sampleManager.score);
  renderSampleSummaryInto(gameoverSummary);

  retryL2Btn.textContent = `Restart Level ${currentLevel}`;
  gameOverOverlay.classList.add('visible');
}

nextLevelBtn.addEventListener('click', () => enterSpaceView(currentLevel === 1 ? 2 : 3));

continueBtn.addEventListener('click', () => {
  isPausedModal = false;
  level1.freeFlight = true;
  levelCompleteOverlay.classList.remove('visible');
});

replayBtn.addEventListener('click', () => enterSpaceView(currentLevel));
completeMenuBtn.addEventListener('click', returnToMenu);
hudRestartBtn.addEventListener('click', () => enterSpaceView(currentLevel));
if (soundBtn) {
  soundBtn.addEventListener('click', () => {
    sound.unlockAndStartMusic();
    const muted = sound.toggleMute();
    soundBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
  });
}
retryL2Btn.addEventListener('click', () => enterSpaceView(currentLevel));
gameoverMenuBtn.addEventListener('click', returnToMenu);

function getInputState() {
  let x = 0;
  let y = 0;

  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;

  // Pointer / touch drag steering when no keyboard direction is pressed
  if (x === 0 && y === 0 && pointer.active && isPlaying) {
    const dx = pointer.x - comet.x;
    const dy = pointer.y - comet.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      x = dx / dist;
      y = dy / dist;
    }
  }

  const boost =
    touchBoostActive ||
    keys.has('Space') ||
    keys.has('ShiftLeft') ||
    keys.has('ShiftRight');

  return { x, y, boost };
}

launchBtn.addEventListener('click', () => enterSpaceView(1));
launchL2Btn.addEventListener('click', () => enterSpaceView(2));
launchL3Btn.addEventListener('click', () => enterSpaceView(3));
menuBtn.addEventListener('click', returnToMenu);

window.addEventListener('keydown', (event) => {
  if (isGameOver && (event.code === 'Enter' || event.code === 'KeyR')) {
    event.preventDefault();
    enterSpaceView(currentLevel);
    return;
  }

  if (isPausedModal && !isGameOver && (event.code === 'Enter' || event.code === 'KeyN') && currentLevel < 3) {
    event.preventDefault();
    enterSpaceView(currentLevel + 1);
    return;
  }

  if (isPlaying && event.code === 'KeyM' && soundBtn) {
    const muted = sound.toggleMute();
    soundBtn.textContent = muted ? 'Sound: Off' : 'Sound: On';
    return;
  }

  if (isPlaying && event.code === 'KeyR') {
    event.preventDefault();
    enterSpaceView(currentLevel);
    return;
  }

  if (!isPlaying && (event.code === 'Enter' || event.code === 'Space')) {
    event.preventDefault();
    enterSpaceView();
    return;
  }

  if ((event.key === 'Escape' || event.code === 'KeyP') && isPlaying) {
    returnToMenu();
    return;
  }

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  keys.add(event.code);
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.code);
});

window.addEventListener('blur', () => {
  keys.clear();
  pointer.active = false;
  pointer.id = null;
  touchBoostActive = false;
  touchBoostBtn.classList.remove('active');
});

// Multi-touch friendly canvas steering
canvas.addEventListener('pointerdown', (event) => {
  if (!isPlaying || pointer.active) return;
  pointer.active = true;
  pointer.id = event.pointerId;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});

window.addEventListener('pointermove', (event) => {
  if (!pointer.active || event.pointerId !== pointer.id) return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});

function releaseSteeringPointer(event) {
  if (pointer.active && event.pointerId === pointer.id) {
    pointer.active = false;
    pointer.id = null;
  }
}

window.addEventListener('pointerup', releaseSteeringPointer);
window.addEventListener('pointercancel', releaseSteeringPointer);

// On-screen Boost button for touch & pointer play
touchBoostBtn.addEventListener('pointerdown', (event) => {
  event.stopPropagation();
  if (!isPlaying) return;
  touchBoostActive = true;
  touchBoostBtn.classList.add('active');
});

function releaseTouchBoost() {
  touchBoostActive = false;
  touchBoostBtn.classList.remove('active');
}

touchBoostBtn.addEventListener('pointerup', releaseTouchBoost);
touchBoostBtn.addEventListener('pointercancel', releaseTouchBoost);
touchBoostBtn.addEventListener('pointerleave', releaseTouchBoost);

window.addEventListener('resize', handleResize);
handleResize();

let lastTimestamp = performance.now();
let lastSampleCount = -1;
let lastScore = -1;
let lastBoostPct = -1;
let lastIntegrity = -1;
let lastTimerSecs = -1;
let pulseTimer = null;

function renderPointerGuide() {
  if (!pointer.active || !isPlaying) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y, 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(103, 232, 249, 0.5)';
  ctx.beginPath();
  ctx.arc(pointer.x, pointer.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function gameLoop(now) {
  const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
  lastTimestamp = now;

  const input = getInputState();
  const activePlay = isPlaying && !isPausedModal;
  const paceScale = currentLevel === 3 ? 1.45 : 1;
  comet.update(dt, activePlay ? input : { x: 0, y: 0, boost: false });
  background.update(
    dt * (currentLevel === 3 ? 1.6 : 1),
    activePlay ? comet.vx : 0,
    activePlay ? comet.vy : 0
  );
  sampleManager.update(
    dt,
    comet,
    activePlay,
    paceScale,
    currentLevel === 1 ? null : obstacleManager
  );

  if (currentLevel === 1) {
    level1.update(dt, comet, sampleManager, activePlay, showLevelComplete);
  } else {
    const baseDiff = currentLevel === 3 ? 1.42 : 1.0;
    const diffScale = baseDiff + Math.min(0.45, sampleManager.collectedCount * 0.022);
    obstacleManager.update(
      dt,
      comet,
      sampleManager,
      activePlay,
      diffScale,
      showGameOver,
      showLevelComplete
    );
  }

  if (levelPill) {
    if (currentLevel === 1) {
      levelPill.textContent = level1.completed
        ? 'LEVEL 1 • FREE FLIGHT'
        : 'LEVEL 1 • TRAINING';
    } else if (currentLevel === 2) {
      levelPill.textContent = 'LEVEL 2 • ASTEROID SECTOR';
    } else {
      levelPill.textContent = 'LEVEL 3 • HYPER GAUNTLET';
    }
  }

  if (timerValue && currentLevel === 3 && obstacleManager.timeRemaining !== null) {
    const secs = Math.ceil(obstacleManager.timeRemaining);
    if (secs !== lastTimerSecs) {
      lastTimerSecs = secs;
      timerValue.textContent = `${secs}s`;
      timerValue.classList.toggle('timer-warn', secs <= 15 && secs > 8);
      timerValue.classList.toggle('timer-crit', secs <= 8);
    }
  }

  const targetGoal = currentLevel === 1 ? level1.targetSamples : obstacleManager.targetSamples;
  const isGoalDone = currentLevel === 1
    ? level1.completed
    : sampleManager.collectedCount >= targetGoal;

  if (activePlay && !halfwayNotified && !isGoalDone && sampleManager.collectedCount >= Math.ceil(targetGoal / 2)) {
    halfwayNotified = true;
    showSuccessToast(`HALFWAY THERE! ${sampleManager.collectedCount} / ${targetGoal} SAMPLES COLLECTED!`, 2200);
  }

  if (objectiveCard && objectiveCount && objectiveBarFill) {
    const progress = Math.min(sampleManager.collectedCount, targetGoal);
    const pct = Math.round((progress / targetGoal) * 100);
    objectiveBarFill.style.width = `${pct}%`;
    objectiveCard.classList.toggle('complete', isGoalDone);
    objectiveCount.textContent = isGoalDone
      ? `COMPLETE (${sampleManager.collectedCount}/${targetGoal})`
      : `${progress} / ${targetGoal} SAMPLES`;
  }

  if (integrityValue) {
    const integ = currentLevel === 1 ? 100 : obstacleManager.integrity;
    if (integ !== lastIntegrity) {
      lastIntegrity = integ;
      integrityValue.textContent = `${integ}%`;
      integrityValue.classList.toggle('integrity-warn', integ <= 50 && integ > 25);
      integrityValue.classList.toggle('integrity-crit', integ <= 25);
    }
  }

  if (tutorialBanner) {
    const prompt = activePlay && currentLevel === 1 ? level1.getTutorialPrompt(sampleManager) : null;
    if (prompt) {
      tutorialBanner.classList.remove('hidden');
      tutorialBanner.classList.toggle('flash', prompt.justCompleted);
      tutorialStepLabel.textContent = prompt.step;
      tutorialText.textContent = prompt.text;
    } else {
      tutorialBanner.classList.add('hidden');
    }
  }

  if (boostBarFill) {
    const boostPct = Math.round(comet.boostEnergy * 100);
    if (boostPct !== lastBoostPct) {
      lastBoostPct = boostPct;
      boostBarFill.style.width = `${boostPct}%`;
    }
  }
  if (sampleManager.collectedCount !== lastSampleCount) {
    if (samplesValue) samplesValue.textContent = String(sampleManager.collectedCount);
    if (cryoCount) cryoCount.textContent = String(sampleManager.countsByType.cryo);
    if (nebulaCount) nebulaCount.textContent = String(sampleManager.countsByType.nebula);
    if (solarCount) solarCount.textContent = String(sampleManager.countsByType.solar);
    if (bioCount) bioCount.textContent = String(sampleManager.countsByType.bio);
    if (chronoCount) chronoCount.textContent = String(sampleManager.countsByType.chrono);
    if (quantumCount) quantumCount.textContent = String(sampleManager.countsByType.quantum);

    if (sampleManager.collectedCount > lastSampleCount && lastSampleCount >= 0 && samplesStat) {
      samplesStat.classList.add('pulse');
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => samplesStat.classList.remove('pulse'), 180);
    }
    lastSampleCount = sampleManager.collectedCount;
  }
  if (scoreValue && sampleManager.score !== lastScore) {
    lastScore = sampleManager.score;
    scoreValue.textContent = String(lastScore);
  }

  // Update warp lines & hit/celebration VFX
  hitFlash = Math.max(0, hitFlash - dt * 2.4);
  if (activePlay && (comet.isBoosting || currentLevel === 3)) {
    const spawnCount = comet.isBoosting ? 2 : 1;
    for (let i = 0; i < spawnCount; i++) {
      if (warpLines.length < 35) {
        warpLines.push({
          x: width + 20,
          y: Math.random() * height,
          len: 45 + Math.random() * 90,
          speed: (comet.isBoosting ? 900 : 620) + Math.random() * 300,
          alpha: comet.isBoosting ? 0.32 : 0.16,
        });
      }
    }
  }
  for (let i = warpLines.length - 1; i >= 0; i--) {
    warpLines[i].x -= warpLines[i].speed * dt;
    if (warpLines[i].x + warpLines[i].len < 0) warpLines.splice(i, 1);
  }
  for (let i = celebrationParticles.length - 1; i >= 0; i--) {
    const p = celebrationParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life += dt;
    if (p.life >= p.maxLife) celebrationParticles.splice(i, 1);
  }

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  if (currentLevel >= 2 && obstacleManager.shakeTimer > 0) {
    const mag = obstacleManager.shakeTimer * 18;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  background.render(ctx);

  // Warp-speed streaks
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 1.2;
  for (const wl of warpLines) {
    ctx.globalAlpha = wl.alpha;
    ctx.beginPath();
    ctx.moveTo(wl.x, wl.y);
    ctx.lineTo(wl.x + wl.len, wl.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  sampleManager.render(ctx);
  if (currentLevel === 1) {
    level1.render(ctx, comet);
  } else {
    obstacleManager.render(ctx);
  }
  renderPointerGuide();

  // Blink comet gently during post-hit invulnerability
  if (currentLevel >= 2 && obstacleManager.invulnTimer > 0 && Math.floor(obstacleManager.invulnTimer * 16) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  comet.render(ctx);

  // Celebration starburst particles
  for (const p of celebrationParticles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Crimson hit-flash vignette
  if (hitFlash > 0.01) {
    ctx.fillStyle = `rgba(225, 29, 72, ${hitFlash * 0.24})`;
    ctx.fillRect(0, 0, width, height);
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
