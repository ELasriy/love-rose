export function createQuality(renderer) {
  let level = 0;
  let count = 0;
  let elapsed = 0;
  let slowWindows = 0;
  let fastWindows = 0;
  const multipliers = [1, 0.84, 0.68, 0.54];

  function resize(width, height) {
    const cap = matchMedia('(pointer: coarse)').matches ? 1.55 : 1.75;
    const pixelBudget = Math.sqrt(2800000 / (width * height));
    const base = Math.min(devicePixelRatio || 1, cap, pixelBudget);
    renderer.setPixelRatio(base * multipliers[level]);
    renderer.setSize(width, height, false);
  }

  return {
    resize,
    sample(delta, { width, height }, glow) {
      count++;
      elapsed += delta;
      if (elapsed < 1.1) return;
      const fps = count / elapsed;
      count = 0;
      elapsed = 0;
      slowWindows = fps < 43 ? slowWindows + 1 : 0;
      fastWindows = fps > 57 ? fastWindows + 1 : 0;
      const next = slowWindows >= 2 ? Math.min(level + 1, multipliers.length - 1)
        : fastWindows >= 7 ? Math.max(level - 1, 0) : level;
      if (next !== level) {
        level = next;
        slowWindows = 0;
        fastWindows = 0;
        glow.value = Math.max(0, 1 - level * 0.46);
        resize(width, height);
      }
    },
  };
}
