import { Scene, Vector3, WebGLRenderer } from 'three';
import { createCamera, finalDistance, frameCamera, setComposition } from './camera.js';
import { createControls } from './controls.js';
import { createQuality } from './performance.js';
import { createTextAtlas } from './textAtlas.js';
import { createTextInstances } from './textInstances.js';
import { dedicationStep, expressionProgress, FILM_LENGTH, filmTime } from './animation.js';

export async function createScene(canvas, languages, config, callbacks) {
  const renderer = new WebGLRenderer({
    canvas, antialias: false, alpha: false, depth: true, stencil: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000);
  const scene = new Scene();
  const camera = createCamera();
  const target = new Vector3();
  const orbit = createControls(camera, canvas, config, callbacks.onInteraction);
  const quality = createQuality(renderer);
  const duration = Math.max(1, Number(config.duration) || FILM_LENGTH);
  let viewport;
  let mesh;
  let lastFrame = 0;
  let elapsed = 0;
  let seconds = 0;
  let state = 'ready';
  let autoRotate = true;
  let lost = false;
  let animationFrame = 0;

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const width = Math.max(1, clientWidth);
    const height = Math.max(1, clientHeight);
    if (viewport?.width === width && viewport?.height === height) return;
    const oldDistance = finalDistance(camera);
    viewport = { width, height };
    camera.aspect = width / height;
    quality.resize(width, height);
    if (state === 'explore') {
      camera.position.sub(orbit.controls.target).multiplyScalar(finalDistance(camera) / oldDistance)
        .add(orbit.controls.target);
      setComposition(camera, viewport, 0.095);
    } else {
      frameCamera(camera, target, seconds, viewport);
    }
  }

  function finish() {
    state = 'explore';
    orbit.reset(target);
    orbit.controls.enabled = true;
    callbacks.onFinish();
  }

  function resetCamera() {
    frameCamera(camera, target, FILM_LENGTH, viewport);
    orbit.reset(target, true);
  }

  function frame(now) {
    if (lost || document.hidden || state === 'ready') return;
    animationFrame = requestAnimationFrame(frame);
    const realDelta = lastFrame ? (now - lastFrame) / 1000 : 0;
    lastFrame = now;
    const delta = Math.min(realDelta, 0.1);
    if (state === 'intro') {
      elapsed += delta;
      seconds = filmTime(elapsed, duration);
      mesh.material.uniforms.uTime.value = seconds;
      frameCamera(camera, target, seconds, viewport);
      callbacks.onProgress(expressionProgress(seconds), dedicationStep(seconds));
      if (seconds >= FILM_LENGTH) finish();
    } else {
      orbit.frame(delta, autoRotate);
    }
    renderer.render(scene, camera);
    if (realDelta) quality.sample(realDelta, viewport, mesh.material.uniforms.uGlow);
  }

  function resume() {
    cancelAnimationFrame(animationFrame);
    lastFrame = 0;
    if (!lost && !document.hidden && state !== 'ready') animationFrame = requestAnimationFrame(frame);
  }

  function onContextLost(event) {
    event.preventDefault();
    lost = true;
    orbit.controls.enabled = false;
    cancelAnimationFrame(animationFrame);
    callbacks.onContext(false);
  }

  function onContextRestored() {
    lost = false;
    orbit.controls.enabled = state === 'explore';
    callbacks.onContext(true);
    resume();
  }

  try {
    const atlas = await createTextAtlas(languages);
    mesh = createTextInstances(atlas, config);
    scene.add(mesh);
    resize();
    // Upload the atlas and compile the shaders behind the welcome screen.
    renderer.render(scene, camera);
    if (renderer.getContext().isContextLost()) throw new Error('Le contexte WebGL est indisponible.');
  } catch (error) {
    orbit.controls.dispose();
    renderer.dispose();
    throw error;
  }

  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange', resume);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  return {
    start(reducedMotion) {
      orbit.controls.enabled = false;
      orbit.controls.autoRotate = false;
      elapsed = reducedMotion ? duration : 0;
      seconds = reducedMotion ? FILM_LENGTH : 0;
      state = 'intro';
      mesh.material.uniforms.uTime.value = seconds;
      frameCamera(camera, target, seconds, viewport);
      renderer.render(scene, camera);
      resume();
    },
    resetCamera,
    setAutoRotate(value) { autoRotate = value; },
  };
}
