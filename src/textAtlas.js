import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { fonts } from './fonts.js';

const FONT_SIZE = 48;
const PADDING = 4;

async function loadFonts() {
  const fontByLanguage = new Map();
  await Promise.all(fonts.map(async ([id, codes]) => {
    const family = `Rose${id}`;
    const url = `${import.meta.env.BASE_URL}assets/fonts/${id}.woff2`;
    const font = await new FontFace(family, `url("${url}")`).load();
    document.fonts.add(font);
    codes.split(' ').forEach((code) => fontByLanguage.set(code, family));
  }));
  return fontByLanguage;
}

export async function createTextAtlas(languages) {
  const fontByLanguage = await loadFonts();
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const width = 2048;

  const entries = languages.map(({ code, text, direction }) => {
    const font = `${FONT_SIZE}px "${fontByLanguage.get(code)}", Georgia, serif`;
    context.font = font;
    context.direction = direction;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    const m = context.measureText(text);
    const left = Math.max(0, Math.ceil(m.actualBoundingBoxLeft));
    const ascent = Math.ceil(m.actualBoundingBoxAscent);
    return {
      text, direction, font, left, ascent,
      width: left + Math.ceil(Math.max(m.width, m.actualBoundingBoxRight)) + 2 * PADDING,
      height: ascent + Math.ceil(m.actualBoundingBoxDescent) + 2 * PADDING,
    };
  });

  let x = 0;
  let y = 0;
  let shelf = 0;
  [...entries].sort((a, b) => b.height - a.height).forEach((entry) => {
    if (x + entry.width > width) {
      x = 0;
      y += shelf;
      shelf = 0;
    }
    Object.assign(entry, { x, y });
    x += entry.width;
    shelf = Math.max(shelf, entry.height);
  });

  canvas.width = width;
  canvas.height = 2 ** Math.ceil(Math.log2(y + shelf));
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  context.fillStyle = '#fff';
  const regions = entries.map((entry) => {
    const { x, y, width, height, font, direction, text, left, ascent } = entry;
    context.font = font;
    context.direction = direction;
    context.fillText(text, x + left + PADDING, y + ascent + PADDING);
    return {
      aspect: width / height,
      uv: [x / canvas.width, 1 - (y + height) / canvas.height, width / canvas.width, height / canvas.height],
    };
  });

  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  return { texture, regions };
}
