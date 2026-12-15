import { expect, test } from '@playwright/test';

function monitor(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

async function openRose(page) {
  await page.goto('./');
  await expect(page.locator('#experience')).toHaveAttribute('data-state', 'ready', { timeout: 18000 });
  await expect(page.getByRole('button', { name: 'Découvrir' })).toBeEnabled();
  const fonts = await page.evaluate(() => [...document.fonts].map(({ family, status }) => ({ family, status })));
  for (const script of ['Arabic', 'Hebrew', 'Chinese', 'Devanagari', 'Khmer', 'Korean']) {
    expect(fonts).toContainEqual({ family: `Rose${script}`, status: 'loaded' });
  }
}

async function swipe(client, start, end) {
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: start });
  for (let step = 1; step <= 7; step++) {
    const points = start.map((point, index) => ({
      id: index,
      x: point.x + (end[index].x - point.x) * step / 7,
      y: point.y + (end[index].y - point.y) * step / 7,
    }));
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('compiled experience, controls and landscape at the Pages subpath', async ({ page }, testInfo) => {
  const errors = monitor(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openRose(page);
  await page.screenshot({ path: testInfo.outputPath('welcome.png') });
  await page.getByRole('button', { name: 'Découvrir' }).click();
  const root = page.locator('#experience');
  await expect(root).toHaveAttribute('data-state', 'explore');
  await expect(page.locator('#expression-count')).toHaveText(/22\s000/);
  await expect(page.locator('#language-count')).toHaveText('117');
  await expect(page.locator('#final-message')).toBeVisible();
  await expect(page.locator('#gestures')).toBeVisible();
  const rotate = page.getByRole('button', { name: 'Rotation automatique' });
  await expect(rotate).toHaveAttribute('aria-pressed', 'false');
  await rotate.click();
  await expect(rotate).toHaveAttribute('aria-pressed', 'true');
  await rotate.click();
  await page.screenshot({ path: testInfo.outputPath('rose.png') });

  if (testInfo.project.name === 'android') {
    const client = await page.context().newCDPSession(page);
    await swipe(client, [{ x: 180, y: 290 }], [{ x: 270, y: 332 }]);
    await expect(page.locator('#gestures')).toBeHidden();
    await page.waitForTimeout(330);
    const before = await page.locator('#rose').screenshot();
    await swipe(client, [{ x: 162, y: 290 }, { x: 239, y: 290 }], [{ x: 98, y: 290 }, { x: 298, y: 290 }]);
    await page.waitForTimeout(330);
    expect(await page.locator('#rose').screenshot()).not.toEqual(before);
    await client.detach();
  } else if (testInfo.project.name === 'desktop') {
    await page.mouse.move(500, 345);
    await page.mouse.down();
    await page.mouse.move(690, 410, { steps: 10 });
    await page.mouse.up();
    await expect(page.locator('#gestures')).toBeHidden();
    await page.mouse.wheel(0, -340);
  }

  await page.getByRole('button', { name: 'Réinitialiser la caméra' }).click();
  await expect(page.locator('#final-message')).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(root).toHaveAttribute('data-state', 'explore');
  expect(await page.locator('#rose').evaluate((canvas) => ({
    width: canvas.clientWidth, height: canvas.clientHeight,
  }))).toEqual({ width: 844, height: 390 });
  await page.screenshot({ path: testInfo.outputPath('landscape.png') });
  expect(errors).toEqual([]);
});

test('the WebGL context can be restored without losing the rose', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'La perte de contexte est simulée une fois sur Chromium.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openRose(page);
  await page.getByRole('button', { name: 'Découvrir' }).click();
  await expect(page.locator('#experience')).toHaveAttribute('data-state', 'explore');
  const canInterrupt = await page.locator('#rose').evaluate((canvas) => {
    const gl = canvas.getContext('webgl2');
    const extension = gl.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    canvas.addEventListener('webglcontextlost', () => {
      setTimeout(() => extension.restoreContext(), 1200);
    }, { once: true });
    extension.loseContext();
    return true;
  });
  test.skip(!canInterrupt, 'WEBGL_lose_context est indisponible dans ce navigateur.');
  await expect(page.locator('#notice')).toBeVisible();
  await expect(page.locator('#notice')).toBeHidden({ timeout: 12000 });
  await expect(page.locator('#expression-count')).toHaveText(/22\s000/);
  await expect(page.getByRole('button', { name: 'Réinitialiser la caméra' })).toBeEnabled();
});

test('full cinematic timeline and replay', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'android', 'Un passage complet suffit pour valider la chronologie.');
  const errors = monitor(page);
  await openRose(page);
  await page.getByRole('button', { name: 'Découvrir' }).click();
  const root = page.locator('#experience');
  await expect(root).toHaveAttribute('data-state', 'intro');
  await expect(page.getByRole('button', { name: 'Rejouer l’animation' })).toBeHidden();
  await page.waitForTimeout(3200);
  await page.screenshot({ path: testInfo.outputPath('bud.png') });
  await expect(page.locator('#expression-count')).not.toHaveText('0');
  await page.waitForTimeout(4250);
  await page.screenshot({ path: testInfo.outputPath('bloom.png') });
  await page.waitForTimeout(3700);
  await page.screenshot({ path: testInfo.outputPath('macro.png') });
  await expect(root).toHaveAttribute('data-state', 'explore', { timeout: 40000 });
  await expect(page.locator('#expression-count')).toHaveText(/22\s000/);
  await page.screenshot({ path: testInfo.outputPath('final.png') });
  await page.getByRole('button', { name: 'Rejouer l’animation' }).click();
  await expect(root).toHaveAttribute('data-state', 'intro');
  await expect(page.locator('#final-message')).toBeHidden();
  await expect(page.locator('#expression-count')).not.toHaveText(/22\s000/);
  expect(errors).toEqual([]);
});
