import { useEffect, useRef, type CSSProperties } from 'react';
import { drawSprite } from '../assets/loader';
import { isSprite, sprites, type SpriteName } from '../assets/manifest';
import type { ImageRef } from '../config/invite';

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Props {
  name: SpriteName;
  /** CSS width in px, or any CSS length */
  width: number | string;
  frame?: number;
  animate?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Draws one manifest sprite on a tiny canvas that CSS scales up. */
export function Sprite({ name, width, frame = 0, animate, className, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const d = sprites[name];
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const paint = (f: number) => { c.clearRect(0, 0, d.w, d.h); drawSprite(c, name, f, 0, 0); };
    paint(frame);
    if (!animate || reducedMotion()) return;
    let f = frame;
    const id = setInterval(() => paint(++f), 1000 / (d.fps ?? 4));
    return () => clearInterval(id);
  }, [name, frame, animate, d]);
  return <canvas ref={ref} width={d.w} height={d.h} aria-hidden className={className} style={{ width, aspectRatio: `${d.w} / ${d.h}`, display: 'block', ...style }} />;
}

/** A config image: manifest sprite or URL. */
export function Picture({ image, alt, className = '', style }: { image: ImageRef; alt: string; className?: string; style?: CSSProperties }) {
  if (isSprite(image)) return <div role="img" aria-label={alt} className={className} style={style}><Sprite name={image} width="100%" /></div>;
  return <img src={image} alt={alt} draggable={false} className={`photo object-cover ${className}`} style={style} />;
}

/** The sender's portrait blinks when it is a two-frame sprite. */
export function Portrait({ image, name, width }: { image: ImageRef; name: string; width: number }) {
  return (
    <div className="shrink-0" style={{ width: width + 10 }}>
      <div className="p-[5px]">
        <div className="frame overflow-hidden" style={{ width, height: width }}>
          {isSprite(image) ? <Blinker name={image} /> : <img src={image} alt={name} className="photo h-full w-full object-cover" />}
        </div>
      </div>
      <div className="plate mt-1 break-words">{name}</div>
    </div>
  );
}

function Blinker({ name }: { name: SpriteName }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const d = sprites[name];
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const paint = (f: number) => { c.clearRect(0, 0, d.w, d.h); drawSprite(c, name, f, 0, 0); };
    paint(0);
    if (d.frames < 2 || reducedMotion()) return;
    let open: ReturnType<typeof setTimeout>;
    const id = setInterval(() => { paint(1); open = setTimeout(() => paint(0), 160); }, 2600);
    return () => { clearInterval(id); clearTimeout(open); };
  }, [name, d]);
  return <canvas ref={ref} width={d.w} height={d.h} aria-hidden style={{ width: '100%', display: 'block' }} />;
}

export const Icon = ({ i, size = 24, light }: { i: number; size?: number; light?: boolean }) => (
  <Sprite name="icons" frame={i} width={size} style={light ? { filter: 'brightness(0) invert(1)' } : undefined} />
);
