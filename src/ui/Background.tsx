import { memo, useEffect, useRef } from 'react';
import { drawSprite } from '../assets/loader';
import { reducedMotion, Sprite } from './Sprite';

const CLOUDS = [
  { top: '15%', w: 200, f: 0, s: 95, d: -20, o: 1, rest: '-40px' },
  { top: '27%', w: 130, f: 1, s: 130, d: -95, o: 0.9, rest: '230px' },
  { top: '38%', w: 240, f: 1, s: 80, d: -55, o: 0.85, rest: '190px' },
  { top: '49%', w: 150, f: 0, s: 115, d: -30, o: 0.8, rest: '10px' },
];

export const Background = memo(function Background({ blurred }: { blurred: boolean }) {
  return (
    <>
      <div className={`absolute inset-0 overflow-hidden ${blurred ? 'blurred' : ''}`} aria-hidden>
        <Sprite name="background" width="100%" style={{ position: 'absolute', inset: 0, height: '100%', objectFit: 'cover', objectPosition: '50% 100%' }} />
        {CLOUDS.map((c, i) => (
          <div key={i} className="cloud" style={{ top: c.top, opacity: c.o, animationDuration: `${c.s}s`, animationDelay: `${c.d}s`, ['--from' as string]: `-${c.w}px`, ['--rest' as string]: c.rest }}>
            <Sprite name="cloud" frame={c.f} width={c.w} />
          </div>
        ))}
        <Sprite name="branch" width={190} style={{ position: 'absolute', left: -28, top: -14 }} />
        <Sprite name="branch" width={150} style={{ position: 'absolute', right: -44, top: -22, transform: 'scaleX(-1)' }} />
      </div>
      <Petals />
    </>
  );
});

/** Low-resolution petal layer, always drifting. Pauses itself when the tab is hidden (rAF). */
function Petals() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const c = cv.getContext('2d')!;
    const still = reducedMotion();
    const W = 390;
    let H = 844;
    const petals = Array.from({ length: still ? 12 : 24 }, () => ({
      x: Math.random() * W, y: Math.random() * H, v: 24 + Math.random() * 34, dx: -10 - Math.random() * 20, p: Math.random() * 6.28, s: Math.random() > 0.35 ? 2 : 1, f: Math.random() * 4,
    }));
    const size = () => { H = Math.round((W * cv.clientHeight) / Math.max(1, cv.clientWidth)); cv.width = W; cv.height = H; c.imageSmoothingEnabled = false; };
    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, W, H);
      for (const p of petals) {
        if (!still) {
          p.p += dt * 1.4;
          p.f += dt * 4;
          p.y += p.v * dt;
          p.x += (p.dx + Math.sin(p.p) * 26) * dt;
          if (p.y > H + 16) { p.y = -16; p.x = Math.random() * (W + 60); }
          if (p.x < -20) p.x = W + 16;
        }
        c.setTransform(p.s, 0, 0, p.s, Math.round(p.x), Math.round(p.y));
        drawSprite(c, 'petal', Math.floor(p.f), 0, 0);
      }
      if (!still) raf = requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(() => { size(); if (still) draw(performance.now()); });
    ro.observe(cv);
    size();
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}

/** A few seconds of falling hearts and petals. */
export function HeartConfetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const c = cv.getContext('2d')!;
    const W = (cv.width = cv.clientWidth);
    const H = (cv.height = cv.clientHeight);
    const n = reducedMotion() ? 14 : 80;
    const bits = Array.from({ length: n }, (_, i) => {
      const left = i % 2 === 0;
      return { x: left ? -10 : W + 10, y: H * 0.72, vx: (left ? 1 : -1) * (70 + Math.random() * 260), vy: -(330 + Math.random() * 420), s: Math.random() > 0.5 ? 2 : 1, r: Math.random() * 6, h: i % 4 !== 0, d: Math.random() * 0.7 };
    });
    let raf = 0;
    const start = performance.now();
    let last = start;
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, W, H);
      if (t > 5) return;
      c.imageSmoothingEnabled = false;
      for (const b of bits) {
        if (t < b.d) continue;
        b.vy = Math.min(120, b.vy + 520 * dt);
        b.vx *= 1 - dt * 0.7;
        b.x += b.vx * dt + Math.sin(t * 3 + b.r) * 0.5;
        b.y += b.vy * dt;
        c.setTransform(b.s, 0, 0, b.s, Math.round(b.x), Math.round(b.y));
        c.globalAlpha = Math.min(1, 5 - t);
        drawSprite(c, b.h ? 'heart' : 'petal', Math.floor(t * 4 + b.r), 0, 0);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} aria-hidden data-testid="confetti" className="pointer-events-none absolute inset-0 z-40 h-full w-full" />;
}
