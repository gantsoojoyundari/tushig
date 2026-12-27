import { motion } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { sound } from '../audio/audio';
import { invite } from '../config/invite';
import { Dialog } from '../ui/Dialog';
import { Layer } from '../ui/Layer';
import { Modal } from '../ui/Modal';
import { Picture, Portrait, Sprite } from '../ui/Sprite';

const { ui } = invite;
const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.45 } };
const bottomPad = { paddingBottom: 'calc(var(--bottom) + 6px)' };

export function Loading({ progress }: { progress: number }) {
  const cells = 12;
  return (
    <Layer {...fade} className="absolute inset-0 z-50 grid place-items-center bg-lavender">
      <div className="text-center" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-label={ui.loading}>
        <div className="pixel nudge mb-5 text-[34px] text-panel" aria-hidden>♥</div>
        <div className="flex gap-[3px] border-[3px] border-plum bg-panel p-[5px]" style={{ boxShadow: '4px 4px 0 rgb(51 32 47 / .5)' }}>
          {Array.from({ length: cells }, (_, i) => <i key={i} className="h-4 w-3" style={{ background: progress * cells > i ? '#D9558F' : '#F7D0E0' }} />)}
        </div>
        <p className="mt-5 text-[20px] text-white">{ui.loading}</p>
      </div>
    </Layer>
  );
}

export function Intro({ onStart }: { onStart: () => void }) {
  const [gone, setGone] = useState(false);
  return (
    <Layer {...fade} className="absolute inset-0 flex flex-col px-4" style={bottomPad}>
      <div className="grid flex-1 place-items-center">
        <motion.button
          type="button"
          data-testid="start"
          className="btn !px-8 !py-5 !text-[18px]"
          animate={gone ? { opacity: 0, scale: 0.8 } : { opacity: 1, scale: [1, 1.05, 1] }}
          transition={gone ? { duration: 0.35 } : { scale: { repeat: Infinity, duration: 1.6 } }}
          disabled={gone}
          onClick={() => { sound.unlock(); sound.tap(); setGone(true); setTimeout(onStart, 380); }}
        >
          {ui.start}
        </motion.button>
      </div>
      <Dialog text={invite.introText} name={invite.senderName} portrait={invite.senderAvatar} />
    </Layer>
  );
}

export function RewardModal({ index, onNext }: { index: number; onNext: () => void }) {
  const r = invite.rounds[index];
  const [sent, setSent] = useState(false);
  return (
    <Modal label={r.itemName} testid="reward">
      <div className="panel mx-auto max-w-[330px] px-6 pb-7 pt-7 text-center">
        <div className="mx-auto w-[176px]"><Picture image={r.itemImage} alt={r.itemName} className="frame h-[176px] w-full overflow-hidden" /></div>
        <div className="plate relative z-10 mx-auto mt-4 w-fit !px-3 !py-2 !text-[11px]">{r.itemName}</div>
        <p className="serif mb-6 mt-4 text-[25px] font-bold leading-[1.2]">{r.rewardText}</p>
        <button type="button" className="btn w-full" data-testid="continue" disabled={sent} onClick={() => { setSent(true); sound.tap(); onNext(); }}>{ui.continue}</button>
      </div>
    </Modal>
  );
}

export function FinalDialog({ onNext }: { onNext: () => void }) {
  return (
    <Layer {...fade} className="absolute inset-0 z-10 flex flex-col justify-end px-4" style={bottomPad}>
      <Dialog text={invite.finalMessage} name={invite.senderName} portrait={invite.senderAvatar} onNext={onNext} nextLabel={ui.continue} />
    </Layer>
  );
}

/* ------------------------------------------------------------- question */

interface Box { x: number; y: number; w: number; h: number }
const hit = (a: Box, b: Box, gap: number) => a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;
const yesScale = (n: number) => Math.min(1.75, 1 + n * 0.09);

export function Question({ onYes }: { onYes: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const yes = useRef<HTMLButtonElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [n, setN] = useState(0);
  const [answered, setAnswered] = useState(false);
  const last = useRef(0);

  const boxOf = (el: HTMLElement, scale = 1): Box => {
    // Layout size, independent of any running transform
    const w = el.offsetWidth, h = el.offsetHeight;
    return { x: el.offsetLeft - (w * (scale - 1)) / 2, y: el.offsetTop - (h * (scale - 1)) / 2, w: w * scale, h: h * scale };
  };

  const home = () => {
    const y = boxOf(yes.current!);
    return { x: y.x + y.w / 2 - no.current!.offsetWidth / 2, y: y.y + y.h + 54 };
  };
  useLayoutEffect(() => {
    setPos(home());
    const ro = new ResizeObserver(() => setPos(home()));
    ro.observe(stage.current!);
    return () => ro.disconnect();
  }, []);

  const flee = (px?: number, py?: number) => {
    const now = performance.now();
    if (answered || !pos || now - last.current < 180) return;
    last.current = now;
    sound.dodge();
    const s = stage.current!;
    const w = no.current!.offsetWidth, h = no.current!.offsetHeight;
    const next = n + 1;
    const blocks = [boxOf(yes.current!, yesScale(next) * 1.08), boxOf(panel.current!)];
    const m = 18, top = 72, bottom = s.clientHeight - h - 34, right = s.clientWidth - w - m;
    const from = { x: px ?? pos.x + w / 2, y: py ?? pos.y + h / 2 };
    let best = pos, score = -1;
    for (let i = 0; i < 80; i++) {
      const p = { x: m + Math.random() * (right - m), y: top + Math.random() * (bottom - top) };
      if (blocks.some((b) => hit({ ...p, w, h }, b, 14))) continue;
      const d = Math.hypot(p.x + w / 2 - from.x, p.y + h / 2 - from.y);
      if (d > score) { best = p; score = d; }
      if (d > 150) break; // far enough: keep it random rather than always the farthest corner
    }
    setPos(best);
    setN(next);
  };

  const near = (e: RPE) => {
    if (e.pointerType !== 'mouse' || !pos) return;
    const r = stage.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const w = no.current!.offsetWidth, h = no.current!.offsetHeight;
    const dx = Math.max(pos.x - x, 0, x - pos.x - w), dy = Math.max(pos.y - y, 0, y - pos.y - h);
    if (Math.hypot(dx, dy) < 40) flee(x, y);
  };

  return (
    <Layer {...fade} ref={stage} className="absolute inset-0" onPointerMove={near} data-testid="question">
      <div ref={panel} className="panel absolute inset-x-5 top-[22%] flex items-center gap-3 p-5">
        <h2 className="serif m-0 flex-1 text-[34px] font-bold leading-[1.1]">{invite.question}</h2>
        <Portrait image={invite.senderAvatar} name={invite.senderName} width={84} />
      </div>
      <motion.button
        ref={yes}
        type="button"
        data-testid="yes"
        className="btn absolute left-1/2 top-[58%] -ml-[72px] w-[144px] !bg-hot !text-[15px] !text-white"
        animate={{ scale: yesScale(n) }}
        transition={{ type: 'spring', stiffness: 300, damping: 18 }}
        onClick={() => { if (answered) return; setAnswered(true); sound.win(); onYes(); }}
      >
        {ui.yes}
      </motion.button>
      <motion.button
        ref={no}
        type="button"
        data-testid="no"
        className="btn quiet absolute left-0 top-0 w-[112px]"
        style={{ visibility: pos ? 'visible' : 'hidden' }}
        initial={false}
        animate={pos ?? { x: 0, y: 0 }}
        transition={n ? { type: 'spring', stiffness: 420, damping: 26 } : { duration: 0 }}
        onPointerDown={(e) => { e.preventDefault(); const r = stage.current!.getBoundingClientRect(); flee(e.clientX - r.left, e.clientY - r.top); }}
        onClick={() => flee()}
      >
        {ui.no}
      </motion.button>
    </Layer>
  );
}

/* ----------------------------------------------------------- celebration */

export function Celebration({ onNext }: { onNext: () => void }) {
  const [grass, setGrass] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setGrass(Math.ceil(ref.current!.clientWidth / 48)), []);
  return (
    <Layer {...fade} ref={ref} className="absolute inset-0 flex flex-col justify-end">
      <div className="relative h-[150px] overflow-hidden" aria-hidden>
        <div className="ride absolute bottom-0"><Sprite name="cyclist" width={160} animate /></div>
      </div>
      <div className="relative bg-ground px-4 pt-14" style={bottomPad}>
        <div className="absolute inset-x-0 -top-[9px] flex overflow-hidden" aria-hidden>
          {Array.from({ length: grass }, (_, i) => <Sprite key={i} name="ground" width={48} className="shrink-0" />)}
        </div>
        <div className="relative"><Dialog text={invite.yesReply} name={invite.senderName} portrait={invite.senderAvatar} onNext={onNext} nextLabel={ui.continue} /></div>
      </div>
    </Layer>
  );
}

/* --------------------------------------------------------------- summary */

export function Summary({ opened, onGift, onReplay }: { opened: number[]; onGift: (i: number) => void; onReplay: () => void }) {
  return (
    <Layer {...fade} className="scroll absolute inset-0 px-5" data-testid="summary">
      <div className="flex min-h-full flex-col justify-center gap-6" style={{ paddingTop: 'calc(var(--top) + 48px)', paddingBottom: 'calc(var(--bottom) + 10px)' }}>
        <motion.section className="panel p-5" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <div className="flex items-center gap-4">
            <Portrait image={invite.senderAvatar} name={invite.senderName} width={84} />
            <h2 className="serif m-0 text-[29px] font-bold leading-[1.08]">{ui.confirmed}</h2>
          </div>
          <ol className="m-0 mt-4 list-none p-0">
            {invite.rounds.map((r, i) => (
              <li key={i} className="flex items-center gap-3 border-t-2 border-dashed border-pink py-2">
                <span className="pixel w-5 text-[12px] text-hot">{i + 1}.</span>
                <span className="flex-1 text-[22px] leading-tight">{r.rewardShort}</span>
                <Picture image={r.rewardIcon} alt="" className="h-9 w-9" />
              </li>
            ))}
          </ol>
        </motion.section>

        <section className="border-[3px] border-dashed border-panel bg-ground/75 px-3 pb-4 pt-4 text-center">
          <h3 className="pixel m-0 mb-3 text-[13px] text-panel">{ui.bonusTitle}</h3>
          <div className="grid grid-cols-3 gap-2">
            {ui.giftNames.map((name, i) => {
              const done = opened.includes(i);
              return (
                <button key={i} type="button" data-testid={`gift${i + 1}`} data-opened={done} className="border-0 bg-transparent p-1 text-panel active:translate-y-[3px]" onClick={() => { sound.tap(); onGift(i); }}>
                  <Sprite name={(['gift1', 'gift2', 'gift3'] as const)[i]} frame={done ? 1 : 0} width={80} className="mx-auto" />
                  <span className="mt-1 block text-[20px] leading-tight">{name}</span>
                  <span className="block text-[16px] leading-tight text-[#FBB1CE]" style={{ visibility: done ? 'visible' : 'hidden' }}>✓ {ui.opened}</span>
                </button>
              );
            })}
          </div>
        </section>
        <button type="button" className="btn quiet mx-auto mb-1" data-testid="replay" onClick={() => { sound.tap(); onReplay(); }}>{ui.playAgain}</button>
      </div>
    </Layer>
  );
}
