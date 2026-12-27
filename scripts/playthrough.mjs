// Plays the whole invitation in real Chrome using only touch events. Run: npm run test:e2e
// Optional: SHOTS=<folder> saves a screenshot of every screen.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';

const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const server = await preview({ configFile: false, logLevel: 'error', build: { outDir: '.test-dist' }, preview: { port: 5196 } });
const URL_ = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=user-gesture-required'] });
let failures = 0;

async function scenario(name, { w = 390, h = 844, dpr = 3, touch = true, tapJump = false, reduced = false, shots = false }, run) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: touch, hasTouch: touch, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const cdp = await ctx.newCDPSession(page);
  const $ = (id) => page.locator(`[data-testid="${id}"]`);
  const down = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...down.values()] });
  const t = {
    page, $, down, send, cdp,
    ok(c, msg) { console.log(`${c ? '  ok  ' : ' FAIL '} [${name}] ${msg}`); if (!c) failures++; },
    stage: (s) => page.waitForSelector(`[data-stage="${s}"]`, { timeout: 20000 }),
    shot: async (n) => { if (SHOTS && shots) await page.screenshot({ path: `${SHOTS}/${name}-${n}.png`, scale: 'css' }); },
    async center(id) { const b = await $(id).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; },
    async press(id) { if (down.has(id)) return; if (!touch) { down.set(id, 1); return page.keyboard.down(KEYS[id]); } down.set(id, { ...(await t.center(id)), id: id === 'jump' ? 1 : id === 'left' ? 2 : 3 }); await send('touchStart'); },
    async release(id) { if (!down.delete(id)) return; if (!touch) return page.keyboard.up(KEYS[id]); /* CDP lifts any finger missing from the list */ await send(down.size ? 'touchMove' : 'touchEnd'); },
    async releaseAll() { for (const k of [...down.keys()]) await t.release(k); },
    async tap(id) { const p = await t.center(id); await page.touchscreen.tap(p.x, p.y); },
    game: () => page.evaluate(() => { const g = window.__game; return { x: g.x, y: g.y, s: g.support, taken: g.itemTaken, p: g.level.platforms, bf: g.level.boyfriend, item: g.level.item, g: g.level.groundY }; }),
    /** Climb with thumbs only until `until` becomes the stage. */
    async climb(until) {
      let multi = false;
      const end = Date.now() + 25000;
      while (Date.now() < end) {
        if ((await page.getAttribute('main', 'data-stage')) === until) { await t.releaseAll(); return { multi }; }
        if (!(await $('jump').count())) { await t.releaseAll(); await page.waitForTimeout(50); continue; }
        const g = await t.game();
        const goal = until.startsWith('reward') ? g.item.on : 2;
        const next = g.s >= goal ? goal : g.s === -2 ? t.next ?? 0 : g.s + 1;
        t.next = next;
        const last = g.s === goal;
        const tx = last ? (until === 'final' ? g.bf.x : g.item.x) : g.p[next].x + g.p[next].w / 2;
        const want = Math.abs(tx - g.x) < 5 ? null : tx > g.x ? 'right' : 'left';
        for (const d of ['left', 'right']) if (d !== want) await t.release(d);
        if (want) await t.press(want);
        if (!last && g.s !== -2 && Math.abs(tx - g.x) < g.p[next].w / 2 + 14) {
          await t.press('jump');
          if (down.size > 1) multi = true;
          if (!tapJump) await page.waitForTimeout(260);
          await t.release('jump');
        }
        await page.waitForTimeout(25);
      }
      throw new Error(`could not reach ${until}: ${JSON.stringify(await t.game())}`);
    },
  };
  try {
    await page.goto(URL_);
    await run(t);
    t.ok(!errors.length, `no console errors ${errors.join(' | ')}`);
  } catch (e) {
    t.ok(false, e.message.split('\n')[0]);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-FAILED.png`, scale: 'css' }).catch(() => {});
  }
  await ctx.close();
}

const KEYS = { left: 'a', right: 'ArrowRight', jump: 'Space' };
const overlap = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

async function full(t) {
  const { page, $ } = t;
  await t.stage('intro');
  await page.waitForTimeout(900);
  await t.shot('01-intro-typing');
  await t.tap('dialog');
  t.ok((await $('dialog').getAttribute('data-done')) === 'true', 'tapping the dialog completes the text');
  await t.shot('02-intro');
  await t.tap('start');
  let multi = false;
  for (const r of [1, 2, 3]) {
    await t.stage(`round${r}`);
    await page.waitForTimeout(700);
    await t.shot(`0${2 + r}-round${r}`);
    multi = (await t.climb(`reward${r}`)).multi || multi;
    t.ok(true, `round ${r} item collected with touch only`);
    await page.waitForTimeout(500);
    await t.shot(`1${r}-reward${r}`);
    await t.tap('continue');
  }
  await t.stage('climb');
  await page.waitForTimeout(500);
  await t.shot('14-climb');
  await t.climb('final');
  t.ok(true, 'reached the boyfriend');
  t.ok(multi, 'multi-touch: arrow held while JUMP pressed');
  await page.waitForTimeout(500);
  await t.tap('dialog');
  await t.shot('15-final');
  await t.tap('dialog');

  await t.stage('question');
  await page.waitForTimeout(700);
  await t.shot('16-question');
  const vp = page.viewportSize();
  let bad = 0, moved = 0;
  for (let i = 0; i < 14; i++) {
    const a = await $('no').boundingBox();
    await t.tap('no');
    await page.waitForTimeout(650);
    const n = await $('no').boundingBox(), y = await $('yes').boundingBox();
    if (Math.hypot(a.x - n.x, a.y - n.y) > 20) moved++;
    if (overlap(n, y) || n.x < 0 || n.y < 0 || n.x + n.width > vp.width || n.y + n.height > vp.height) bad++;
  }
  t.ok(moved === 14 && bad === 0, `"Үгүй" dodged ${moved}/14, off-screen or covering "Тийм": ${bad}`);
  t.ok((await page.getAttribute('main', 'data-stage')) === 'question', '"Үгүй" can never be chosen');
  await t.shot('17-question-dodged');
  await t.tap('yes');
  await t.stage('celebrate');
  await page.waitForTimeout(1100);
  await t.shot('18-celebrate');
  await page.waitForTimeout(1800);
  await t.tap('dialog');
  await t.shot('19-celebrate');
  await t.tap('dialog');
  await t.stage('summary');
  await page.waitForTimeout(700);
  await t.shot('20-summary');

  // gift 1
  await t.tap('gift1');
  await page.waitForTimeout(500);
  await t.shot('21-opening');
  await $('photos').waitFor();
  await page.waitForTimeout(1100);
  await t.shot('22-photos');
  await t.tap('photo2');
  await page.waitForTimeout(500);
  await t.shot('23-photo-big');
  await $('photo-big').getByRole('button').tap();
  await $('photo-big').waitFor({ state: 'detached' });
  await $('back').tap();
  // gift 2
  await $('photos').waitFor({ state: 'detached' });
  await $('gift2').tap();
  await $('song').waitFor();
  await page.waitForFunction(() => document.querySelector('audio').duration > 5);
  await page.waitForTimeout(400);
  await $('play').tap();
  await page.waitForTimeout(1500);
  const at = () => page.evaluate(() => { const a = document.querySelector('audio'); return { t: a.currentTime, p: a.paused, d: a.duration }; });
  let a = await at();
  t.ok(!a.p && a.t > 0.8, `song plays (${a.t.toFixed(1)}s of ${a.d.toFixed(0)}s)`);
  await $('fwd10').tap();
  await page.waitForTimeout(250);
  const b = await at();
  t.ok(b.t > a.t + 9, `+10s works (${b.t.toFixed(1)}s)`);
  const s = await $('seek').boundingBox();
  await page.touchscreen.tap(s.x + s.width * 0.7, s.y + s.height / 2);
  await page.waitForTimeout(250);
  a = await at();
  t.ok(Math.abs(a.t / a.d - 0.7) < 0.08, `seek bar works (${((a.t / a.d) * 100).toFixed(0)}%)`);
  await t.shot('24-song');
  await $('back10').tap();
  await $('play').tap();
  await page.waitForTimeout(200);
  t.ok((await at()).p, 'song pauses');
  await $('back').tap();
  await $('song').waitFor({ state: 'detached' });
  // gift 3
  await $('gift3').tap();
  await $('envelope').waitFor();
  await page.waitForTimeout(300);
  await t.shot('25-envelope');
  await page.waitForTimeout(1500);
  await t.shot('26-envelope-open');
  await $('letter').waitFor();
  await page.waitForTimeout(2500);
  await t.shot('27-letter-typing');
  await $('paper').tap();
  await page.waitForTimeout(150);
  t.ok((await $('paper').getAttribute('data-done')) === 'true', 'letter completes on tap');
  await t.shot('28-letter');
  await $('back').tap();
  await $('letter').waitFor({ state: 'detached' });
  const marks = await page.locator('[data-opened="true"]').count();
  t.ok(marks === 3, `opened gifts are marked (${marks}/3)`);
  await t.shot('29-summary-opened');
  await page.reload();
  await t.stage('summary');
  t.ok((await page.locator('[data-opened="true"]').count()) === 3, 'progress survives a refresh');
  await page.waitForTimeout(600);
  await $('replay').tap();
  await t.stage('intro');
  t.ok(true, 'replay returns to the intro');
}

async function keyboard(t) {
  const { page, $ } = t;
  await t.stage('intro');
  await page.waitForTimeout(800);
  await t.shot('intro');
  await $('start').click({ force: true });
  await t.stage('round1');
  await page.waitForTimeout(500);
  await t.shot('round1');
  await t.climb('reward1');
  await t.stage('reward1');
  t.ok(true, 'round 1 finished with the keyboard');
  await page.reload();
  await t.stage('reward1');
  await $('continue').click();
  await t.stage('round2');
  t.ok(true, 'refresh on a reward resumes correctly');
  await page.evaluate(() => localStorage.setItem('sakura-invite:v1', JSON.stringify({ stage: 'question' })));
  await page.goto(URL_);
  await t.stage('question');
  await page.waitForTimeout(600);
  // Chase the button with the mouse
  const dist = [];
  for (let i = 0; i < 8; i++) {
    const n = await $('no').boundingBox();
    await page.mouse.move(n.x + n.width / 2, n.y + n.height / 2, { steps: 6 });
    await page.waitForTimeout(550);
    const m = await $('no').boundingBox();
    dist.push(Math.hypot(m.x - n.x, m.y - n.y));
  }
  t.ok(dist.every((d) => d > 20), 'mouse approach makes "Үгүй" run away');
  await t.shot('question');
}

async function rounds(t) {
  await t.stage('intro');
  await t.page.waitForTimeout(500);
  await t.shot('intro');
  await t.tap('start');
  for (const r of [1, 2, 3]) {
    await t.stage(`round${r}`);
    await t.page.waitForTimeout(400);
    await t.shot(`round${r}`);
    await t.climb(`reward${r}`);
    await t.page.waitForTimeout(400);
    await t.shot(`reward${r}`);
    await t.tap('continue');
  }
  await t.stage('climb');
  await t.climb('final');
  t.ok(true, 'all 3 rounds completed');
  await t.page.waitForTimeout(500);
  await t.shot('final');
  for (const s of ['question', 'celebrate', 'summary']) {
    await t.page.evaluate((stage) => localStorage.setItem('sakura-invite:v1', JSON.stringify({ stage })), s);
    await t.page.reload();
    await t.stage(s);
    await t.page.waitForTimeout(700);
    await t.shot(s);
    const over = await t.page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => !e.closest('[aria-hidden],canvas') && e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).length);
    t.ok(over === 0, `${s}: nothing overflows sideways`);
  }
}

async function fps(t) {
  await t.stage('intro');
  await t.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await t.tap('start');
  await t.stage('round1');
  await t.page.waitForTimeout(1200);
  await t.press('right');
  const r = await t.page.evaluate(() => new Promise((ok) => {
    const d = []; let l = performance.now(); const s = l;
    const f = (n) => { d.push(n - l); l = n; n - s < 4000 ? requestAnimationFrame(f) : ok({ fps: (d.length / (n - s)) * 1000, p95: d.sort((a, b) => a - b)[Math.floor(d.length * 0.95)] }); };
    requestAnimationFrame(f);
  }));
  await t.releaseAll();
  t.ok(r.fps > 55, `gameplay with 4x CPU slowdown: ${r.fps.toFixed(0)} fps, p95 frame ${r.p95.toFixed(1)}ms`);
}

const only = process.argv[2];
const run = (n, o, f) => (!only || only === n ? scenario(n, o, f) : null);
await run('fps', {}, fps); // alone, so the measurement is honest
await Promise.all([
  run('main', { shots: true }, full),
  run('small', { w: 360, h: 560, dpr: 2, tapJump: true, shots: true }, rounds),
  run('desktop', { w: 1280, h: 860, dpr: 1, touch: false, shots: true }, keyboard),
  run('reduced', { w: 430, h: 932, reduced: true, shots: true }, rounds),
]);
await browser.close();
await server.close();
console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
process.exit(failures ? 1 : 0);
