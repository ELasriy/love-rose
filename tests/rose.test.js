import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Vector3 } from 'three';
import { languages } from '../src/languages.js';
import { fonts } from '../src/fonts.js';
import { COUNTS, LEAVES, PETALS, createRoseSamples, distributeLanguages, randomGenerator } from '../src/roseGeometry.js';
import { dedicationStep, expressionProgress, FILM_LENGTH, filmTime } from '../src/animation.js';
import { createCamera, frameCamera } from '../src/camera.js';

test('117 languages, including RTL scripts, each have one bundled font', () => {
  assert.equal(languages.length, 117);
  assert.equal(new Set(languages.map(({ code }) => code)).size, 117);
  const coverage = fonts.flatMap(([id, codes]) => {
    assert.ok(existsSync(new URL(`../public/assets/fonts/${id}.woff2`, import.meta.url)));
    return codes.split(' ');
  });
  assert.deepEqual([...coverage].sort(), languages.map(({ code }) => code).sort());
  for (const language of languages) {
    assert.ok(language.text.trim());
    if (/\p{Script=Arabic}|\p{Script=Hebrew}/u.test(language.text)) assert.equal(language.direction, 'rtl');
  }
});

test('exactly 22,000 valid surface samples with all languages evenly represented', () => {
  const samples = createRoseSamples();
  assert.equal(samples.length, 22000);
  assert.ok(PETALS >= 30 && PETALS <= 45);
  assert.ok(LEAVES >= 3 && LEAVES <= 5);
  const counts = [0, 0, 0];
  for (const { kind, open, closed, width, height, closedWidth, closedHeight } of samples) {
    counts[kind]++;
    assert.ok([width, height, closedWidth, closedHeight].every((n) => Number.isFinite(n) && n > 0));
    for (const pose of [open, closed]) {
      assert.ok([...pose.position, ...pose.u, ...pose.v].every(Number.isFinite));
      assert.ok(Math.abs(pose.u.dot(pose.v)) < 0.0001);
    }
  }
  assert.deepEqual(counts, [COUNTS.petals, COUNTS.stem, COUNTS.leaves]);
  const order = distributeLanguages(samples.length, languages.length, randomGenerator(42));
  const occurrences = Array(languages.length).fill(0);
  order.forEach((language) => occurrences[language]++);
  assert.equal(Math.min(...occurrences), 188);
  assert.equal(Math.max(...occurrences), 189);
  assert.notDeepEqual(order.slice(0, 117), [...new Set(order)].sort((a, b) => a - b));
});

test('the configured duration preserves the progression and ends with the dedication', () => {
  assert.equal(filmTime(15, 30), 12.5);
  assert.equal(filmTime(30, 30), FILM_LENGTH);
  assert.equal(expressionProgress(0), 0);
  assert.equal(expressionProgress(FILM_LENGTH), 1);
  assert.equal(dedicationStep(0), 0);
  assert.equal(dedicationStep(FILM_LENGTH), 4);
});

test('the rotating rose fits the final frame in portrait and landscape', () => {
  const samples = createRoseSamples();
  const target = new Vector3();
  const axis = new Vector3(0, 1, 0);
  const point = new Vector3();
  for (const [width, height] of [[360, 520], [390, 664], [768, 1024], [844, 390], [1280, 720]]) {
    const camera = createCamera();
    camera.aspect = width / height;
    frameCamera(camera, target, FILM_LENGTH, { width, height });
    for (let turn = 0; turn < 12; turn++) {
      camera.updateMatrixWorld();
      for (const { open } of samples) {
        point.copy(open.position).project(camera);
        assert.ok(Math.abs(point.x) < 0.965 && Math.abs(point.y) < 0.965, `Frame ${width}×${height}`);
      }
      camera.position.sub(target).applyAxisAngle(axis, Math.PI / 6).add(target);
      camera.lookAt(target);
    }
  }
});
