import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { sound } from '../audio/audio';
import { invite } from '../config/invite';
import { Game, type Mode, type Options } from '../game/engine';
import type { RoundNo } from '../game/level';
import { Layer } from '../ui/Layer';
import { Icon, reducedMotion } from '../ui/Sprite';

interface Props {
  round: RoundNo;
  itemTaken: boolean;
  spawn: Options['spawn'];
  mode: Mode;
  blurred: boolean;
  onCollected: () => void;
  onReached: () => void;
}

const { ui } = invite;

/** Mounted once per round (keyed by round), so the engine always starts clean. */
export function GameScreen(p: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const cb = useRef(p);
  cb.current = p;
  const [flash, setFlash] = useState(0);
  const [banner, setBanner] = useState(p.spawn === 'start');

  useEffect(() => {
    const g = new Game(canvas.current!, {
      round: p.round,
      itemTaken: p.itemTaken,
      spawn: p.spawn,
      nameTag: invite.senderName,
      heroTag: invite.recipientName,
      hint: ui.crownHint,
      reducedMotion: reducedMotion(),
      events: {
        onJump: () => sound.jump(),
        onGrab: () => { sound.collect(); setFlash((n) => n + 1); },
        onCollected: () => cb.current.onCollected(),
        onReach: () => sound.win(),
        onReached: () => cb.current.onReached(),
      },
    });
    game.current = g;
    g.mode = cb.current.mode;
    // Removing the screen also counts as a resize, and can arrive after the refs are cleared.
    const measure = () => { if (root.current && pad.current) g.resize(root.current.clientWidth, root.current.clientHeight, pad.current.offsetTop); };
    const ro = new ResizeObserver(measure);
    ro.observe(root.current!);
    ro.observe(pad.current!);
    measure();
    g.start();
    if (import.meta.env.MODE === 'test' || import.meta.env.DEV) (window as unknown as { __game: Game }).__game = g;

    const keys: Record<string, 'left' | 'right' | 'jump'> = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
    };
    const key = (down: boolean) => (e: KeyboardEvent) => {
      const k = keys[e.code];
      if (!k || cb.current.mode !== 'play') return;
      e.preventDefault();
      if (k !== 'jump') g.input[k] = down;
      else if (!down) g.releaseJump();
      else if (!e.repeat) g.pressJump();
    };
    const kd = key(true), ku = key(false);
    const clear = () => g.clearInput();
    addEventListener('keydown', kd);
    addEventListener('keyup', ku);
    addEventListener('blur', clear);
    const t = setTimeout(() => setBanner(false), 1900);
    return () => {
      g.stop();
      ro.disconnect();
      clearTimeout(t);
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      removeEventListener('blur', clear);
    };
    // The engine owns its state for the whole round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const g = game.current!;
    g.mode = p.mode;
    if (p.mode !== 'play') g.clearInput();
  }, [p.mode]);

  return (
    <Layer ref={root} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div className={`absolute inset-0 ${p.blurred ? 'blurred' : ''}`}>
        <canvas ref={canvas} className="absolute left-0 top-0 w-full" data-testid="game" />
        <header className="pointer-events-none absolute inset-x-0 text-center" style={{ top: 'calc(var(--top) + 6px)' }}>
          <h1 className="pixel title-shadow m-0 text-[26px] tracking-[3px]">{ui.gameTitle}</h1>
          <p className="pixel mt-3 inline-block bg-ground/70 px-2 py-2 text-[8px] leading-none text-white">{ui.controlsHint}</p>
        </header>
        <div ref={pad} className="absolute inset-x-0 bottom-0" style={{ height: 'calc(clamp(136px, 22dvh, 184px) + env(safe-area-inset-bottom))' }}>
          {p.mode === 'play' && <Controls game={game} />}
        </div>
      </div>
      <AnimatePresence>
        {banner && (
          <motion.div key="banner" className="pointer-events-none absolute inset-x-0 top-[26%] text-center" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.05 }} transition={{ duration: 0.5 }}>
            <span className="serif serif-glow text-[64px] font-bold leading-none tracking-[4px]">{ui.round} {p.round}</span>
          </motion.div>
        )}
      </AnimatePresence>
      {flash > 0 && <div key={flash} className="flash" />}
    </Layer>
  );
}

function Controls({ game }: { game: React.RefObject<Game | null> }) {
  const [dir, setDir] = useState(0);
  const [jump, setJump] = useState(false);
  // Fingers on the arrow pad. The newest one wins, and sliding between ◀ and ▶ works.
  const fingers = useRef(new Map<number, number>());
  const jumpers = useRef(new Set<number>());
  const zone = useRef<HTMLDivElement>(null);

  const apply = () => {
    const d = [...fingers.current.values()].pop() ?? 0;
    const g = game.current;
    if (g) { g.input.left = d < 0; g.input.right = d > 0; }
    setDir(d);
  };
  const move = (e: RPE, start = false) => {
    if (!start && !fingers.current.has(e.pointerId)) return;
    const r = zone.current!.getBoundingClientRect();
    fingers.current.set(e.pointerId, e.clientX < r.left + r.width / 2 ? -1 : 1);
    apply();
  };
  const lift = (e: RPE) => { fingers.current.delete(e.pointerId); apply(); };
  const grab = (e: RPE) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } };
  const jumpUp = (e: RPE) => {
    jumpers.current.delete(e.pointerId);
    if (!jumpers.current.size) { game.current?.releaseJump(); setJump(false); }
  };
  const noMenu = (e: { preventDefault(): void }) => e.preventDefault();

  // iOS ignores touch-action in places; a non-passive listener stops magnifier, scroll and zoom.
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current!;
    const stop = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchstart', stop, { passive: false });
    el.addEventListener('touchmove', stop, { passive: false });
    return () => { el.removeEventListener('touchstart', stop); el.removeEventListener('touchmove', stop); };
  }, []);

  return (
    <div ref={wrap} className="flex h-full items-center justify-between px-5 pt-3" style={{ paddingBottom: 'calc(var(--bottom) + 4px)', touchAction: 'none' }} onContextMenu={noMenu}>
      <div
        ref={zone}
        className="flex gap-3 p-2"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => { grab(e); move(e, true); }}
        onPointerMove={(e) => move(e)}
        onPointerUp={lift}
        onPointerCancel={lift}
        onLostPointerCapture={lift}
      >
        <div role="button" aria-label={ui.left} data-testid="left" className={`key h-[74px] w-[74px] ${dir < 0 ? 'down' : ''}`}><Icon i={0} size={40} /></div>
        <div role="button" aria-label={ui.right} data-testid="right" className={`key h-[74px] w-[74px] ${dir > 0 ? 'down' : ''}`}><Icon i={1} size={40} /></div>
      </div>
      <div
        role="button"
        aria-label={ui.jump}
        data-testid="jump"
        className={`key jump h-[108px] w-[108px] ${jump ? 'down' : ''}`}
        onPointerDown={(e) => { grab(e); jumpers.current.add(e.pointerId); game.current?.pressJump(); setJump(true); }}
        onPointerUp={jumpUp}
        onPointerCancel={jumpUp}
        onLostPointerCapture={jumpUp}
      >
        {ui.jump}
      </div>
    </div>
  );
}
