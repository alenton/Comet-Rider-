import { SpaceBackground } from './spaceBackground.js';
import { CometPreview } from './comet.js';

const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');

const titleOverlay = document.getElementById('title-overlay');
const hudOverlay = document.getElementById('hud-overlay');
const launchBtn = document.getElementById('launch-btn');
const menuBtn = document.getElementById('menu-btn');

let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

const background = new SpaceBackground(width, height);
const comet = new CometPreview(width, height);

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
}

function enterSpaceView() {
  titleOverlay.classList.remove('visible');
  hudOverlay.classList.remove('hidden');
}

function returnToMenu() {
  hudOverlay.classList.add('hidden');
  titleOverlay.classList.add('visible');
}

launchBtn.addEventListener('click', enterSpaceView);
menuBtn.addEventListener('click', returnToMenu);

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    returnToMenu();
  }
});

window.addEventListener('resize', handleResize);
handleResize();

let lastTimestamp = performance.now();

function gameLoop(now) {
  const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
  lastTimestamp = now;

  background.update(dt);
  comet.update(dt);

  ctx.clearRect(0, 0, width, height);
  background.render(ctx);
  comet.render(ctx);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
