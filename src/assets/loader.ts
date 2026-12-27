import { isSprite, sprites, type SpriteDef, type SpriteName } from './manifest';

type Sheet = HTMLCanvasElement | HTMLImageElement;
const sheets = new Map<SpriteName, Sheet>();

export const sheet = (name: SpriteName): Sheet => {
  let s = sheets.get(name);
  if (!s) sheets.set(name, (s = paint(sprites[name])));
  return s;
};

export function drawSprite(c: CanvasRenderingContext2D, name: SpriteName, frame: number, x: number, y: number) {
  const d = sprites[name];
  c.drawImage(sheet(name), (frame % d.frames) * d.w, 0, d.w, d.h, x, y, d.w, d.h);
}

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

function paint(d: SpriteDef): HTMLCanvasElement {
  const out = canvas(d.w * d.frames, d.h);
  const octx = out.getContext('2d')!;
  for (let f = 0; f < d.frames; f++) {
    const cv = canvas(d.w, d.h);
    const c = cv.getContext('2d', { willReadFrequently: true })!;
    d.draw(c, f);
    if (d.outline) outline(c, d.w, d.h, d.outline);
    octx.drawImage(cv, f * d.w, 0);
  }
  return out;
}

function outline(c: CanvasRenderingContext2D, w: number, h: number, col: string) {
  const { data } = c.getImageData(0, 0, w, h);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 128;
  c.fillStyle = col;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) c.fillRect(x, y, 1, 1);
}

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => fail(new Error(`Image not found: ${src}`));
    i.src = src;
  });

/** Loads or paints all art, custom images and fonts. A missing file never blocks the invite. */
export async function preload(refs: string[], fontText: string, onProgress: (p: number) => void) {
  const jobs: (() => Promise<unknown> | void)[] = [];
  for (const name of Object.keys(sprites) as SpriteName[]) {
    const d = sprites[name];
    jobs.push(async () => {
      if (!d.src) return void sheet(name);
      try {
        sheets.set(name, await loadImage(d.src));
      } catch (e) {
        console.warn(e, '- using the placeholder');
        sheet(name);
      }
    });
  }
  for (const r of refs) if (!isSprite(r)) jobs.push(() => loadImage(r).catch((e) => console.warn(e)));
  for (const f of ["400 10px 'Press Start 2P'", "500 20px 'Handjet'", "700 20px 'Handjet'", "600 30px 'Cormorant'", "700 30px 'Cormorant'"])
    jobs.push(() => Promise.race([document.fonts.load(f, fontText), new Promise((r) => setTimeout(r, 4000))]).catch(() => {}));

  let done = 0;
  const start = performance.now();
  let sliceStart = start;
  await Promise.all(
    jobs.map(async (job) => {
      // Yield between heavy paints so the loading bar keeps moving.
      if (performance.now() - sliceStart > 12) {
        await new Promise((r) => setTimeout(r));
        sliceStart = performance.now();
      }
      await job();
      onProgress(++done / jobs.length);
    }),
  );
  const left = 900 - (performance.now() - start);
  if (left > 0) await new Promise((r) => setTimeout(r, left));
}
