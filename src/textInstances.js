import {
  BufferAttribute, CustomBlending, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3,
} from 'three';
import { COUNTS, createRoseSamples, distributeLanguages, randomGenerator } from './roseGeometry.js';
import vertexShader from './shaders/text.vert.glsl?raw';
import fragmentShader from './shaders/text.frag.glsl?raw';

const TAU = Math.PI * 2;

function createAttributes(samples, regions) {
  const random = randomGenerator(421);
  const order = distributeLanguages(samples.length, regions.length, random);
  const names = {
    cloud: 3, bud: 3, bloom: 3, budU: 3, budV: 3, bloomU: 3, bloomV: 3,
    atlasRect: 4, aLayout: 4, tone: 4, timing: 3,
  };
  const attributes = {};
  Object.entries(names).forEach(([name, size]) => {
    attributes[name] = new InstancedBufferAttribute(new Float32Array(samples.length * size), size);
  });
  const cover = new Set();
  samples.forEach(({ closed, open, kind, layer, t, width, height, closedWidth, closedHeight, edge, tint }, index) => {
    const language = order[index];
    cover.add(language);
    const { uv, aspect } = regions[language];
    const ray = random() * TAU;
    const radius = 0.8 + Math.pow(random(), 0.79) * 10.8;
    const cloud = new Vector3(
      Math.cos(ray) * radius, kind ? -1.4 - random() * 4.3 : 0.1 + random() * 5.7,
      Math.sin(ray) * radius * 0.86,
    );
    const size = Math.min(width * 1.10, height * aspect * 1.18);
    const budSize = Math.min(closedWidth * 1.09, closedHeight * aspect * 1.18);
    const drift = random();
    const arrival = (0.15 + Math.pow(random(), 2.15) * 4.60) + (kind ? 0.27 : 0);
    const reveal = kind === 0
      ? 4.77 + layer * 0.27 + drift * 0.37
      : 3.45 + layer * 0.33 + t * 0.26 + drift * 0.37;
    attributes.cloud.setXYZ(index, ...cloud);
    attributes.bud.setXYZ(index, ...closed.position);
    attributes.bloom.setXYZ(index, ...open.position);
    attributes.budU.setXYZ(index, ...closed.u);
    attributes.budV.setXYZ(index, ...closed.v);
    attributes.bloomU.setXYZ(index, ...open.u);
    attributes.bloomV.setXYZ(index, ...open.v);
    attributes.atlasRect.setXYZW(index, ...uv);
    attributes.aLayout.setXYZW(index, budSize, size, aspect, drift);
    attributes.tone.setXYZW(index, kind, t, edge, tint * 0.59 + random() * 0.41);
    attributes.timing.setXYZ(index, arrival, reveal, random());
  });
  if (samples.length !== COUNTS.total || cover.size !== regions.length) {
    throw new Error('Le nombre d’expressions ou la couverture des langues est incorrect.');
  }
  return attributes;
}

export function createTextInstances(atlas, config) {
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([
    -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
  ]), 3));
  const attributes = createAttributes(createRoseSamples(), atlas.regions);
  Object.entries(attributes).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
  geometry.instanceCount = COUNTS.total;
  const material = new ShaderMaterial({
    vertexShader, fragmentShader, side: DoubleSide, transparent: true, forceSinglePass: true,
    depthTest: true, depthWrite: true, blending: CustomBlending,
    blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    uniforms: {
      uAtlas: { value: atlas.texture },
      uTime: { value: 0 },
      uGlow: { value: 1 },
      uPetal: { value: colorVector(config.petalColor) },
      uLeaf: { value: colorVector(config.leafColor) },
    },
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

function colorVector(hex) {
  const rgb = /^#[0-9a-f]{6}$/i.test(hex) ? Number.parseInt(hex.slice(1), 16) : 0xe895ae;
  return new Vector3((rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
}
