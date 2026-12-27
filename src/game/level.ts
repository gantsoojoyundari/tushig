import type { SpriteName } from '../assets/manifest';

/** The world is always 195 art pixels wide; height follows the screen. */
export const WORLD_W = 195;

export const PHYS = {
  speed: 88,
  accelGround: 900,
  accelAir: 650,
  gravity: 1000,
  /** Full jump rises ~92px; the tallest step is 60px. */
  jumpV: 428,
  /** Extra gravity while rising with JUMP released. The lightest tap still clears a 60px step. */
  releaseGravity: 1.45,
  maxFall: 420,
  coyote: 0.1,
  buffer: 0.12,
} as const;

export type RoundNo = 1 | 2 | 3;
export interface Platform { x: number; y: number; w: number }
export interface Level {
  groundY: number;
  height: number;
  platforms: Platform[];
  item: { x: number; y: number; sprite: SpriteName; on: number };
  boyfriend: { x: number; y: number } | null;
  startX: number;
  startDir: 1 | -1;
}

const LAYOUT: Record<RoundNo, { p: [number, number][]; item: [number, SpriteName]; startX: number; dir: 1 | -1 }> = {
  1: { p: [[52, 64], [124, 64]], item: [1, 'orbDress'], startX: 20, dir: 1 },
  2: { p: [[113, 48], [60, 48], [7, 48]], item: [2, 'orbHair'], startX: 175, dir: -1 },
  3: { p: [[36, 48], [82, 48], [124, 64]], item: [0, 'crown'], startX: 18, dir: 1 },
};

export function buildLevel(round: RoundNo, height: number, groundY: number): Level {
  const l = LAYOUT[round];
  // Short screens squeeze the staircase so three steps and the heroine always fit under the title.
  const step = Math.max(34, Math.min(60, (groundY - 104) / 3));
  const platforms = l.p.map(([x, w], i) => ({ x, w, y: Math.round(groundY - step * (i + 1)) }));
  const on = l.item[0];
  return {
    groundY,
    height,
    platforms,
    item: { x: platforms[on].x + platforms[on].w / 2, y: platforms[on].y - 17, sprite: l.item[1], on },
    boyfriend: round === 3 ? { x: platforms[2].x + 46, y: platforms[2].y } : null,
    startX: l.startX,
    startDir: l.dir,
  };
}
