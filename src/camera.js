import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { leafSurface } from './roseGeometry.js';

const radians = MathUtils.degToRad;
const leaf = leafSurface(2, 0.68, -0.05);
const otherLeaf = leafSurface(2, 0.40, 0.14);
const leafTip = leafSurface(2, 0.78, 0.14);
const whole = new Vector3(0, -0.58, 0);

// Seconds, center of interest, frame radius, azimuth, elevation and vertical composition.
const shots = [
  [0, [0, 0.15, 0], 4.45, -14, 2, 0],
  [1.4, [0, 0.46, 0], 3.97, -10, 3, 0],
  [3.1, [0, 1.10, 0], 2.63, -3, 4, 0],
  [4.7, [0, 1.40, 0], 2.24, 4, 6, 0],
  [5.8, [0, 1.45, 0], 2.35, 9, 15, 0],
  [7.3, [0, 1.42, 0], 2.34, 19, 28, 0],
  [8.3, [0, 1.35, 0], 2.12, 32, 34, 0],
  [9.1, [0.79, 1.46, 1.53], 0.72, 41, 31, 0],
  [9.65, [1.02, 1.49, 1.42], 0.29, 43, 19, 0],
  [10.3, [...leafTip], 0.19, 44, 46, 0],
  [11.4, [...leaf], 0.095, 39, 67, 0],
  [12.6, [...leaf], 0.12, 21, 65, 0],
  [13.45, [...otherLeaf], 0.30, 0, 35, 0],
  [14.6, [0.02, -0.45, 0.15], 0.94, -21, 9, 0],
  [15.5, [0, 0.15, 0], 1.42, -36, 4, 0],
  [16.7, [0, 1.28, 0], 2.06, -60, 17, 0],
  [18.1, [0, 1.27, 0], 2.30, -98, 23, 0],
  [20.2, [0, 1.26, 0], 2.42, -165, 33, 0],
  [21.9, [0, 1.16, 0], 2.49, -214, 29, 0],
  [23.25, [...whole], 3.10, -247, 19, 0.045],
  [25, [...whole], 3.54, -261, 22, 0.095],
].map(([time, center, radius, azimuth, elevation, offset]) => [
  time, [...center, radius, radians(azimuth), radians(elevation), offset],
]);

function tangent(before, after) {
  return before * after <= 0 ? 0 : 2 / (1 / before + 1 / after);
}

function interpolate(a, b, before, after, time) {
  const duration = b[0] - a[0];
  const u = (time - a[0]) / duration;
  const u2 = u * u;
  const u3 = u2 * u;
  return a[1].map((value, index) => {
    const next = b[1][index];
    const slope = (next - value) / duration;
    const start = before ? tangent((value - before[1][index]) / (a[0] - before[0]), slope) : 0;
    const end = after ? tangent(slope, (after[1][index] - next) / (after[0] - b[0])) : 0;
    return (2 * u3 - 3 * u2 + 1) * value + (u3 - 2 * u2 + u) * duration * start
      + (-2 * u3 + 3 * u2) * next + (u3 - u2) * duration * end;
  });
}

export function createCamera() {
  return new PerspectiveCamera(42, 1, 0.025, 55);
}

function distanceFor(camera, size, isFinal) {
  const halfFov = Math.tan(radians(camera.fov * 0.5));
  if (isFinal) {
    return Math.max(size / halfFov, 3.05 / (halfFov * camera.aspect)) + 0.88;
  }
  // Keep the closeups close in portrait while the wider bloom shots retain their edges.
  const horizontal = size * MathUtils.clamp(camera.aspect, 0.72, 1);
  return horizontal / (halfFov * Math.min(camera.aspect, 1));
}

export function frameCamera(camera, target, time, viewport) {
  const next = shots.findIndex(([end]) => end > time);
  const values = next < 0 ? shots.at(-1)[1]
    : next === 0 ? shots[0][1]
    : interpolate(shots[next - 1], shots[next], shots[next - 2], shots[next + 1], time);
  const [x, y, z, size, azimuth, elevation, offset] = values;
  const startFit = MathUtils.smoothstep(time, 21.9, 25);
  const distance = MathUtils.lerp(distanceFor(camera, size, false), distanceFor(camera, size, true), startFit);
  const horizontal = Math.cos(elevation) * distance;
  target.set(x, y, z);
  camera.position.set(
    x + Math.sin(azimuth) * horizontal,
    y + Math.sin(elevation) * distance,
    z + Math.cos(azimuth) * horizontal,
  );
  camera.lookAt(target);
  setComposition(camera, viewport, offset);
}

export function setComposition(camera, { width, height }, offset) {
  if (offset === 0) camera.clearViewOffset();
  else {
    const lift = width <= height ? 1 : height <= 620 ? 0.15 : 0.40;
    camera.setViewOffset(width, height, 0, height * offset * lift, width, height);
  }
}

export function finalDistance(camera) {
  return distanceFor(camera, shots.at(-1)[1][3], true);
}
