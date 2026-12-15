import { MathUtils } from 'three';

export const FILM_LENGTH = 25;

export function expressionProgress(time) {
  const early = MathUtils.smoothstep(time, 0, 3.0);
  const late = MathUtils.smoothstep(time, 1.45, 6.85);
  return 0.77 * early + 0.23 * late;
}

export function dedicationStep(time) {
  if (time >= 24.72) return 4;
  if (time >= 24.37) return 3;
  if (time >= 23.98) return 2;
  if (time >= 23.52) return 1;
  return 0;
}

export function filmTime(elapsed, duration) {
  return Math.min(FILM_LENGTH, FILM_LENGTH * elapsed / duration);
}
