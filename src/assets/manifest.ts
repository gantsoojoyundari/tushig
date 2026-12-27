/**
 * ASSET MANIFEST. Every picture in the site is loaded from here.
 *
 * To use your own art:
 *   1. Put a PNG in public/sprites/, e.g. public/sprites/heroine-1.png
 *   2. Add  src: '/sprites/heroine-1.png'  to the entry below.
 * The PNG must be a HORIZONTAL strip: (w * frames) x h pixels, transparent
 * background, frames left to right. To change resolution, edit w / h too;
 * the on-screen size is unaffected for UI art. `npm run dev` + /tools/sprites.html
 * shows every sheet and lets you download it as a template.
 *
 *  sprite            frame w x h   frames  contents
 *  ----------------  ------------  ------  ---------------------------------------
 *  heroine0..3       32 x 40       8       0-1 idle, 2-5 walk, 6 jump, 7 fall.
 *                                          Faces RIGHT, feet on the bottom row.
 *                                          0 teal top, 1 dress, 2 pink hair, 3 crown
 *  boyfriend         32 x 40       2       0 idle, 1 blink. Feet on the bottom row
 *  portraitSender    48 x 48       2       0 idle, 1 blink
 *  cyclist           64 x 56       4       riding loop, faces RIGHT
 *  orbDress, orbHair 16 x 16       4       glow loop
 *  crown             16 x 16       4       glint loop
 *  itemDress/Hair/Crown 48 x 48    1       framed picture in the reward modal
 *  reward*           24 x 24       1       icons in the final list
 *  platform          16 x 12       3       0 left cap, 1 middle (repeats), 2 right cap
 *  ground            16 x 16       2       0 grass top, 1 fill
 *  background        240 x 520     1       full scene, anchored to the bottom
 *  cloud             80 x 40       2       two cloud shapes
 *  branch            120 x 80      1       top-left corner (mirrored for the right)
 *  petal             8 x 8         4       tumbling loop
 *  heart             16 x 16       2       beat loop
 *  sparkle           7 x 7         4       twinkle
 *  gift1..3          32 x 32       2       0 closed, 1 lid open
 *  envelope*         80 x 58       1       closed / back (behind paper) / front
 *  photo1..4         64 x 64       1       polaroid placeholders
 *  songCover         64 x 64       1       album cover
 *  icons             16 x 16       8       left, right, play, pause, sound, muted, -10, +10
 */
import * as art from './art';
import type { Ctx } from './art';

export interface SpriteDef {
  /** Size of ONE frame, in art pixels */
  w: number;
  h: number;
  frames: number;
  /** Playback speed when a component animates the sprite */
  fps?: number;
  /** URL of your own PNG strip. When set, `draw` is ignored. */
  src?: string;
  /** Code-drawn placeholder */
  draw: (c: Ctx, frame: number) => void;
  /** Adds a 1px outline of this color around the placeholder */
  outline?: string;
}

const INK = '#4A2340';
const hero = (look: number): SpriteDef => ({ w: 32, h: 40, frames: 8, fps: 2, outline: INK, draw: (c, f) => art.drawHeroine(c, look, f) });
const one = (w: number, h: number, draw: (c: Ctx) => void, outline?: string): SpriteDef => ({ w, h, frames: 1, draw, outline });

const defs = {
  heroine0: hero(0),
  heroine1: hero(1),
  heroine2: hero(2),
  heroine3: hero(3),
  boyfriend: { w: 32, h: 40, frames: 2, fps: 1, outline: INK, draw: art.drawBoyfriend },
  portraitSender: { w: 48, h: 48, frames: 2, fps: 1, draw: art.drawPortrait },
  cyclist: { w: 64, h: 56, frames: 4, fps: 8, outline: INK, draw: art.drawCyclist },

  orbDress: { w: 16, h: 16, frames: 4, fps: 6, draw: (c, f) => art.drawOrb(c, f, '#FFF1F6', '#FF8FBC', '#E05A95') },
  orbHair: { w: 16, h: 16, frames: 4, fps: 6, draw: (c, f) => art.drawOrb(c, f, '#FFF3FB', '#E58BE0', '#A65CC4') },
  crown: { w: 16, h: 16, frames: 4, fps: 6, outline: INK, draw: art.drawCrownSmall },
  itemDress: one(48, 48, (c) => art.drawItem(c, 'dress')),
  itemHair: one(48, 48, (c) => art.drawItem(c, 'hair')),
  itemCrown: one(48, 48, (c) => art.drawItem(c, 'crown')),
  rewardDinner: one(24, 24, (c) => art.drawReward(c, 'dinner'), INK),
  rewardPhotobooth: one(24, 24, (c) => art.drawReward(c, 'photobooth'), INK),
  rewardMovie: one(24, 24, (c) => art.drawReward(c, 'movie'), INK),
  rewardDessert: one(24, 24, (c) => art.drawReward(c, 'dessert'), INK),

  platform: { w: 16, h: 12, frames: 3, draw: art.drawPlatform },
  ground: { w: 16, h: 16, frames: 2, draw: art.drawGround },
  background: one(240, 520, art.drawBackground),
  cloud: { w: 80, h: 40, frames: 2, draw: art.drawCloud },
  branch: one(120, 80, art.drawBranch),
  petal: { w: 8, h: 8, frames: 4, fps: 6, draw: art.drawPetal },
  heart: { w: 16, h: 16, frames: 2, fps: 2, outline: INK, draw: art.drawHeart },
  sparkle: { w: 7, h: 7, frames: 4, fps: 8, draw: art.drawSparkle },

  gift1: { w: 32, h: 32, frames: 2, outline: INK, draw: (c, f) => art.drawGift(c, f, '#F48FB8', '#D9558F', '#FFF1F6') },
  gift2: { w: 32, h: 32, frames: 2, outline: INK, draw: (c, f) => art.drawGift(c, f, '#9B8FD6', '#7568B8', '#FFD36B') },
  gift3: { w: 32, h: 32, frames: 2, outline: INK, draw: (c, f) => art.drawGift(c, f, '#FFF1F6', '#F3BBD2', '#D9558F') },
  envelopeClosed: one(80, 58, (c) => art.drawEnvelope(c, 'closed'), INK),
  envelopeBack: one(80, 58, (c) => art.drawEnvelope(c, 'back'), INK),
  envelopeFront: one(80, 58, (c) => art.drawEnvelope(c, 'front'), INK),

  photo1: one(64, 64, (c) => art.drawPhoto(c, 1)),
  photo2: one(64, 64, (c) => art.drawPhoto(c, 2)),
  photo3: one(64, 64, (c) => art.drawPhoto(c, 3)),
  photo4: one(64, 64, (c) => art.drawPhoto(c, 4)),
  songCover: one(64, 64, art.drawCover),
  icons: { w: 16, h: 16, frames: 8, draw: art.drawIcon },
} satisfies Record<string, SpriteDef>;

export type SpriteName = keyof typeof defs;
export const sprites: Record<SpriteName, SpriteDef> = defs;
export const isSprite = (ref: string): ref is SpriteName => ref in sprites;
