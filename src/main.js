import { SpaceBackground } from './spaceBackground.js';
import { CometRider } from './comet.js';
import { SampleManager } from './samples.js';

const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');

const titleOverlay = document.getElementById('title-overlay');
const hudOverlay = document.getElementById('hud-overlay');
const controlsHint = document.getElementById('controls-hint');
const boostBarFill = document.getElementById('boost-bar-fill');
const samplesValue = document.getElementById('samples-value');
const scoreValue = document.getElementById('score-value');
const launchBtn = document.getElementById('launch-btn');
const menuBtn = document.getElementById('menu-btn');

let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let isPlaying = false;

const background = new SpaceBackground(width, height);
const comet = new CometRider(width, height);
const sampleManager = new SampleManager(width, height);

const keys = new Set();
const pointer = {
  active: false,
  x: 0,
  y: 0,
};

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
}

function enterSpaceView() {
  isPlaying = true;
  sampleManager.reset();
  comet.setMode('playing');
  titleOverlay.classList.remove('visible');
  hudOverlay.classList.remove('hidden');
  controlsHint.classList.remove('hidden');
}

function returnToMenu() {
  isPlaying = false;
  keys.clear();
  pointer.active = false;
  sampleManager.reset();
  comet.setMode('menu');
  hudOverlay.classList.add('hidden');
  controlsHint.classList.add('hidden');
  titleOverlay.classList.add('visible');
}

function getInputState() {
  let x = 0;
  let y = 0;

  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;

  // Pointer-hold steering when no keyboard direction is pressed
  if (x === 0 && y === 0 && pointer.active && isPlaying) {
    const dx = pointer.x - comet.x;
    const dy = pointer.y - comet.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      x = dx / dist;
      y = dy / dist;
    }
  }

  const boost = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { x, y, boost };
}

launchBtn.addEventListener('click', enterSpaceView);
menuBtn.addEventListener('click', returnToMenu);

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isPlaying) {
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
});

canvas.addEventListener('pointerdown', (event) => {
  if (!isPlaying) return;
  pointer.active = true;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});

window.addEventListener('pointermove', (event) => {
  if (!pointer.active) return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});

window.addEventListener('pointerup', () => {
  pointer.active = false;
});

window.addEventListener('pointercancel', () => {
  pointer.active = false;
});

window.addEventListener('resize', handleResize);
handleResize();

let lastTimestamp = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
  lastTimestamp = now;

  const input = getInputState();
  comet.update(dt, input);
  background.update(dt, isPlaying ? comet.vx : 0, isPlaying ? comet.vy : 0);
  sampleManager.update(dt, comet, isPlaying);

  if (boostBarFill) {
    boostBarFill.style.width = `${Math.round(comet.boostEnergy * 100)}%`;
  }
  if (samplesValue) {
    samplesValue.textContent = String(sampleManager.collectedCount);
  }
  if (scoreValue) {
    scoreValue.textContent = String(sampleManager.score);
  }

  ctx.clearRect(0, 0, width, height);
  background.render(ctx);
  sampleManager.render(ctx);
  comet.render(ctx);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
