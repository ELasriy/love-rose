import { Vector3 } from 'three';

export const COUNTS = Object.freeze({ petals: 18500, stem: 1500, leaves: 2000, total: 22000 });
export const BASE = 0.91;
export const BOTTOM = -3.46;
const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// From the skirt of the rose to the closely wrapped central whorl.
// Each row specifies count, radial reach, half width, lip height and cup depth.
const rings = [
  [7, 2.26, 1.20, 0.15, 0.69],
  [7, 2.00, 1.06, 0.55, 0.68],
  [7, 1.63, 0.94, 0.86, 0.63],
  [6, 1.26, 0.76, 1.06, 0.53],
  [5, 0.91, 0.60, 1.18, 0.37],
  [4, 0.53, 0.40, 1.17, 0.29],
];

export const PETALS = rings.reduce((sum, [count]) => sum + count, 0);

export function randomGenerator(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), seed | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

export function stemCenter(t) {
  return new Vector3(
    -0.46 * Math.pow(1 - t, 1.6) + 0.26 * Math.sin(Math.PI * t),
    BOTTOM + (BASE - BOTTOM) * t,
    -0.16 * Math.sin(TAU * t) - 0.09 * (1 - t),
  );
}

function petalSurface(layer, angle, scale, asymmetry, phase) {
  const [, reach, width, lip, cup] = rings[layer];
  return (t, s, open) => {
    const edge = s * s;
    const end = Math.pow(t, 5);
    const shoulder = Math.pow(Math.sin(Math.PI * t * 0.82), 0.73);
    const wave = end * (0.052 * Math.sin(8.6 * s + phase) + 0.026 * Math.sin(19 * s - phase));
    const roll = Math.pow(t, 8) * (1 - 0.62 * edge);
    const radial = reach * scale * (0.08 + 0.98 * t - 0.21 * edge * end)
      + 0.09 * roll + wave;
    const span = width * scale * shoulder * s + asymmetry * t * t * (1 - 0.25 * edge);
    const lift = Math.sin(phase) * (0.25 - 0.024 * layer);
    const height = (lip + lift) * Math.pow(t, 0.79) + cup * Math.sin(Math.PI * t)
      + (0.31 - 0.024 * layer) * edge * shoulder - (0.24 - 0.037 * layer) * roll
      + wave * (1.65 - layer * 0.12) + asymmetry * s * shoulder * t;

    // The bud wraps each sheet around a tapered oval, with its tips folded inward.
    const budRadius = (0.12 + (0.82 - 0.098 * layer) * Math.pow(Math.sin(Math.PI * t * 0.88), 0.66))
      * (1 - 0.53 * end) * scale;
    const wrapped = angle + s * (0.67 + layer * 0.056) * shoulder + 0.24 * t;
    const budY = BASE + (2.38 - 0.08 * layer) * t - 0.28 * edge * end + wave;
    if (!open) return new Vector3(Math.sin(wrapped) * budRadius, budY, Math.cos(wrapped) * budRadius);

    const turn = angle + (0.15 + 0.038 * layer) * t * t;
    return new Vector3(
      Math.sin(turn) * radial + Math.cos(turn) * span,
      BASE + height * (0.96 + 0.18 * (scale - 1)),
      Math.cos(turn) * radial - Math.sin(turn) * span,
    );
  };
}

function stemSurface(t, s) {
  const radius = 0.082 + 0.032 * t + 0.044 * Math.pow(t, 22);
  const angle = s * Math.PI + t * 0.74;
  return stemCenter(t).add(new Vector3(Math.sin(angle) * radius, 0, Math.cos(angle) * radius));
}

const leafLayouts = [
  // Height on the stem, azimuth, length, half width, lift.
  [0.19, -0.93, 1.21, 0.36, 0.31],
  [0.43, 2.70, 1.43, 0.51, 0.69],
  [0.55, 0.79, 1.32, 0.43, 0.52],
  [0.81, 4.05, 0.88, 0.24, 0.42],
];

export const LEAVES = leafLayouts.length;

export function leafSurface(index, t, s, open = true) {
  const [height, angle, length, width, lift] = leafLayouts[index];
  const root = stemCenter(height);
  const blade = Math.max(0, (t - 0.16) / 0.84);
  const broad = Math.pow(Math.sin(Math.PI * blade), 0.82);
  const teeth = 1 + 0.047 * Math.sin(blade * 54 * Math.PI + s) * Math.pow(Math.abs(s), 5);
  const span = (0.017 * (1 - t) + width * broad * teeth) * s + 0.08 * t * t;
  const reach = length * t;
  const y = lift * Math.sin(t * 1.9) - 0.19 * s * s * broad
    + 0.16 * s * broad + 0.025 * Math.sin(20 * t - s * 12) * broad * s;
  if (!open) {
    return root.add(new Vector3(
      Math.sin(angle) * reach * 0.19 + Math.cos(angle) * span * 0.22,
      y * 0.42 + reach * 0.67,
      Math.cos(angle) * reach * 0.19 - Math.sin(angle) * span * 0.22,
    ));
  }
  return root.add(new Vector3(
    Math.sin(angle) * reach + Math.cos(angle) * span,
    y,
    Math.cos(angle) * reach - Math.sin(angle) * span,
  ));
}

function frame(surface, t, s, open) {
  const position = surface(t, s, open);
  const u = surface(t, s + 0.002, open).sub(surface(t, s - 0.002, open));
  const before = Math.max(0, t - 0.002);
  const after = Math.min(1, t + 0.002);
  const v = surface(after, s, open).sub(surface(before, s, open));
  const span = u.length() / 0.004;
  const run = v.length() / (after - before);
  u.normalize();
  v.addScaledVector(u, -v.dot(u)).normalize();
  return { position, u, v, span, run };
}

function distribute(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  let cumulative = 0;
  let previous = 0;
  return weights.map((weight) => {
    cumulative += weight;
    const next = Math.round(cumulative * total / sum);
    const count = next - previous;
    previous = next;
    return count;
  });
}

function sampleSheet(samples, surface, count, rows, kind, layer, random, tint = 0.5) {
  const weights = Array.from({ length: rows }, (_, row) => {
    const t = (row + 0.5) / rows;
    return kind === 1 ? 1 : 0.13 + frame(surface, t, 0, true).span;
  });
  distribute(count, weights).forEach((columns, row) => {
    for (let column = 0; column < columns; column++) {
      const s = 2 * (column + 0.5 + (random() - 0.5) * 0.46) / columns - 1;
      const t = (row + 0.5 + (random() - 0.5) * 0.50 + 0.18 * s) / rows;
      const closed = frame(surface, t, s, false);
      const open = frame(surface, t, s, true);
      samples.push({
        closed, open, kind, layer, t, tint,
        width: open.span * 2 / columns,
        height: open.run / rows,
        closedWidth: closed.span * 2 / columns,
        closedHeight: closed.run / rows,
        edge: Math.max(Math.pow(Math.abs(s), 3), Math.pow(t, 6)),
      });
    }
  });
}

export function createRoseSamples() {
  const samples = [];
  const random = randomGenerator(96371);
  const petalWeights = rings.map(([n, reach, width]) => n * Math.pow(reach * width, 0.62));
  distribute(COUNTS.petals, petalWeights).forEach((layerCount, layer) => {
    const [count, reach] = rings[layer];
    const sizes = Array.from({ length: count }, () => 0.86 + random() * 0.25);
    distribute(layerCount, sizes).forEach((size, i) => {
      const angle = layer * GOLDEN_ANGLE + (i + (random() - 0.5) * 0.31) * TAU / count;
      const surface = petalSurface(layer, angle, sizes[i], (random() - 0.42) * 0.43, random() * TAU);
      sampleSheet(samples, surface, size, Math.round(34 + 12 * reach), 0, layer, random, random());
    });
  });
  sampleSheet(samples, stemSurface, COUNTS.stem, 137, 1, 0, random);
  distribute(COUNTS.leaves, [1, 1.45, 1.25, 0.63]).forEach((count, index) => {
    const surface = (t, s, open) => leafSurface(index, t, s, open);
    const veinCount = 40;
    sampleSheet(samples, surface, count - veinCount, 36, 2, index, random);
    for (let i = 0; i < veinCount; i++) {
      const t = (i + 0.65) / veinCount;
      const s = (random() - 0.5) * 0.12;
      const closed = frame(surface, t, s, false);
      const open = frame(surface, t, s, true);
      for (const pose of [closed, open]) [pose.u, pose.v] = [pose.v, pose.u.negate()];
      samples.push({
        closed, open, kind: 2, layer: index, t, edge: 1, tint: 0.78,
        width: open.run * 1.44 / veinCount, height: 0.033,
        closedWidth: closed.run * 1.44 / veinCount, closedHeight: 0.019,
      });
    }
  });
  return samples;
}

export function distributeLanguages(count, languageCount, random) {
  const order = Array.from({ length: count }, (_, index) => index % languageCount);
  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}
