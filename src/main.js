import './style.css';
import { config } from './config.js';
import { languages } from './languages.js';
import { COUNTS } from './roseGeometry.js';
import { createScene } from './scene.js';

const byId = (id) => document.getElementById(id);
const root = byId('experience');
const discover = byId('discover');
const stats = root.querySelector('.stats');
const toolbar = root.querySelector('.toolbar');
const dedication = byId('dedication');
const gestures = byId('gestures');
const notice = byId('notice');
const rotate = byId('rotate');
const fullscreen = byId('fullscreen');
const expressionCount = byId('expression-count');
const loadStatus = byId('load-status');
const format = new Intl.NumberFormat('fr-FR', { useGrouping: true });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let autoRotate = !reducedMotion.matches;
let previousCount = -1;
let previousStep = -1;
let experience;
let audio;

byId('intro-note').textContent = config.introMessage;
byId('final-message').textContent = config.finalMessage;
byId('language-count').textContent = languages.length;
if (config.recipient.trim()) {
  const recipient = byId('recipient');
  recipient.textContent = `Pour ${config.recipient.trim()}, avec tout mon amour.`;
  recipient.hidden = false;
}
if (config.sender.trim()) {
  const sender = byId('sender');
  sender.textContent = `— ${config.sender.trim()}`;
  sender.hidden = false;
}
rotate.setAttribute('aria-pressed', autoRotate);

if (config.music.enabled && config.music.file) {
  const file = config.music.file.replace(/^\/+/, '');
  if (!/^([a-z]+:|\/\/)/i.test(config.music.file) && !file.split('/').includes('..')) {
    audio = new Audio(`${import.meta.env.BASE_URL}${file}`);
    audio.preload = 'none';
    audio.loop = true;
    audio.volume = Math.max(0, Math.min(1, config.music.volume));
  }
}

function updateProgress(progress, step) {
  const count = Math.round(progress * COUNTS.total);
  if (count !== previousCount) {
    expressionCount.textContent = format.format(count);
    previousCount = count;
  }
  if (step !== previousStep) {
    dedication.dataset.step = step;
    dedication.hidden = step === 0;
    previousStep = step;
  }
}

function start() {
  root.dataset.state = 'intro';
  toolbar.hidden = true;
  gestures.hidden = true;
  stats.hidden = false;
  if (audio) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }
  updateProgress(0, 0);
  experience.start(reducedMotion.matches);
}

function finish() {
  root.dataset.state = 'explore';
  toolbar.hidden = false;
  gestures.hidden = false;
  byId('replay').focus({ preventScroll: true, focusVisible: false });
}

function hideOverlays() {
  gestures.hidden = true;
  dedication.hidden = true;
}

const requestFullscreen = root.requestFullscreen ?? root.webkitRequestFullscreen;
const exitFullscreen = document.exitFullscreen ?? document.webkitExitFullscreen;
const fullscreenEnabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
fullscreen.hidden = !fullscreenEnabled || !requestFullscreen || !exitFullscreen;
const isFullscreen = () => Boolean(document.fullscreenElement ?? document.webkitFullscreenElement);
async function toggleFullscreen() {
  try {
    if (isFullscreen()) await exitFullscreen.call(document);
    else await requestFullscreen.call(root);
  } catch {
    fullscreen.hidden = true;
  }
}
function updateFullscreen() {
  fullscreen.setAttribute('aria-pressed', isFullscreen());
}
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('webkitfullscreenchange', updateFullscreen);
fullscreen.addEventListener('click', toggleFullscreen);

discover.addEventListener('click', start);
byId('replay').addEventListener('click', start);
byId('reset').addEventListener('click', () => {
  experience.resetCamera();
  dedication.hidden = false;
});
rotate.addEventListener('click', () => {
  autoRotate = !autoRotate;
  experience.setAutoRotate(autoRotate);
  rotate.setAttribute('aria-pressed', autoRotate);
});

try {
  if (languages.length !== 117 || new Set(languages.map(({ code }) => code)).size !== 117) {
    throw new Error('La liste des 117 langues est incomplète.');
  }
  experience = await createScene(byId('rose'), languages, config, {
    onProgress: updateProgress,
    onFinish: finish,
    onInteraction: hideOverlays,
    onContext(restored) {
      notice.hidden = restored;
      if (!restored) notice.textContent = 'Le rendu 3D est interrompu. La rose reprendra dès qu’il sera rétabli.';
      discover.disabled = !restored;
      toolbar.inert = !restored;
    },
  });
  experience.setAutoRotate(autoRotate);
  discover.disabled = false;
  loadStatus.textContent = '';
  root.dataset.state = 'ready';
} catch (error) {
  console.error(error);
  root.dataset.state = 'unavailable';
  loadStatus.textContent = 'Impossible de préparer la rose. Réessaie avec un navigateur compatible WebGL 2.';
}
