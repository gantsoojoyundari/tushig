import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { placeholderSong, sound } from '../audio/audio';
import { invite } from '../config/invite';
import { useTypewriter } from '../ui/Dialog';
import { Modal } from '../ui/Modal';
import { Icon, Picture, reducedMotion, Sprite } from '../ui/Sprite';

const { ui } = invite;

const Back = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="btn mt-6 w-full" data-testid="back" onClick={() => { sound.tap(); onClick(); }}>{ui.back}</button>
);
const Title = ({ children }: { children: string }) => <h2 className="serif m-0 mb-4 text-center text-[34px] font-bold leading-none">{children}</h2>;

/** Shaking box first, then the gift itself. */
export function Gift({ index, muted, onOpened, onClose }: { index: number; muted: boolean; onOpened: () => void; onClose: () => void }) {
  const [phase, setPhase] = useState<'shake' | 'lid' | 'open'>('shake');
  const opened = useRef(onOpened);
  opened.current = onOpened;
  useEffect(() => {
    if (index === 1 && !invite.song.audioUrl) void placeholderSong().catch(() => {});
    const a = setTimeout(() => { setPhase('lid'); sound.collect(); }, 1300);
    const b = setTimeout(() => { setPhase('open'); opened.current(); }, 1750);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [index]);

  if (phase !== 'open')
    return (
      <Modal label={ui.opening} onClose={onClose} testid="opening" key="opening">
        <div className="text-center">
          <div className={`mx-auto w-[170px] ${phase === 'shake' ? 'shake' : ''}`}><Sprite name={(['gift1', 'gift2', 'gift3'] as const)[index]} frame={phase === 'lid' ? 1 : 0} width={170} /></div>
          <p className="pixel title-shadow mt-6 text-[16px]">{ui.opening}</p>
        </div>
      </Modal>
    );
  if (index === 0) return <Photos onClose={onClose} />;
  if (index === 1) return <Song onClose={onClose} muted={muted} />;
  return <Letter onClose={onClose} />;
}

/* --------------------------------------------------------------- photos */

const TILT = [-5, 4, 3, -4];
function Photos({ onClose }: { onClose: () => void }) {
  const [big, setBig] = useState<number | null>(null);
  return (
    <>
      <Modal key="photos" label={ui.photosTitle} onClose={onClose} testid="photos">
        <div className="panel p-5">
          <Title>{ui.photosTitle}</Title>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 px-1 pt-2">
            {invite.photos.map((p, i) => (
              <motion.button key={i} type="button" data-testid={`photo${i + 1}`} initial={{ opacity: 0, scale: 0.6, rotate: 0 }} animate={{ opacity: 1, scale: 1, rotate: TILT[i] }} transition={{ delay: 0.12 * i, type: 'spring', stiffness: 260, damping: 18 }} className={`relative border-2 border-plum bg-white p-2 pb-1 ${i % 2 === 0 && i === invite.photos.length - 1 ? 'col-span-2 mx-auto w-1/2' : ''}`} style={{ boxShadow: '3px 3px 0 rgb(51 32 47 / .35)' }} onClick={() => { sound.tap(); setBig(i); }}>
                <Tape i={i} />
                <Picture image={p.image} alt={p.caption} className="aspect-square w-full overflow-hidden" />
                <span className="serif block truncate py-1 text-[18px] font-semibold">{p.caption}</span>
              </motion.button>
            ))}
          </div>
          <Back onClick={onClose} />
        </div>
      </Modal>
      <AnimatePresence>
        {big !== null && (
          <Modal key="big" label={invite.photos[big].caption} onClose={() => setBig(null)} testid="photo-big">
            <button type="button" aria-label={ui.close} className="relative block w-full border-[3px] border-plum bg-white p-3 pb-2" style={{ boxShadow: '6px 6px 0 rgb(51 32 47 / .6)' }} onClick={() => { sound.tap(); setBig(null); }}>
              <Tape i={big} />
              <Picture image={invite.photos[big].image} alt={invite.photos[big].caption} className="aspect-square w-full overflow-hidden" />
              <span className="serif block pb-1 pt-3 text-[28px] font-bold leading-none">{invite.photos[big].caption}</span>
            </button>
          </Modal>
        )}
      </AnimatePresence>
    </>
  );
}

const Tape = ({ i }: { i: number }) => (
  <i aria-hidden className="absolute left-1/2 z-10 h-5 w-16" style={{ top: -11, transform: `translateX(-50%) rotate(${i % 2 ? 5 : -6}deg)`, opacity: 0.88, background: `repeating-linear-gradient(90deg, ${i % 2 ? '#B9AEE6 0 6px, #D3CBF3 6px 12px' : '#F48FB8 0 6px, #FBC3D9 6px 12px'})` }} />
);

/* ----------------------------------------------------------------- song */

const time = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const SEGMENTS = 20;

function Song({ onClose, muted }: { onClose: () => void; muted: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [src, setSrc] = useState(invite.song.audioUrl);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [len, setLen] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!invite.song.audioUrl) placeholderSong().then((u) => alive && setSrc(u), () => alive && setFailed(true));
    const a = audio.current!;
    return () => { alive = false; a.pause(); sound.setMusic(true); };
  }, []);
  useEffect(() => { if (audio.current) audio.current.muted = muted; }, [muted, src]);

  const seek = (t: number) => {
    const a = audio.current!;
    if (!Number.isFinite(a.duration)) return;
    a.currentTime = Math.max(0, Math.min(a.duration - 0.05, t));
    setNow(a.currentTime);
  };
  const toggle = () => {
    const a = audio.current!;
    if (a.paused) a.play().catch((e: DOMException) => { if (e.name !== 'AbortError') setFailed(true); });
    else a.pause();
  };
  const filled = len ? Math.round((now / len) * SEGMENTS) : 0;

  return (
    <Modal key="song" label={ui.songTitle} onClose={onClose} testid="song">
      <div className="panel p-5">
        <audio
          ref={audio}
          src={src || undefined}
          preload="auto"
          data-testid="audio"
          onPlay={() => { sound.setMusic(false); setPlaying(true); }}
          onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); sound.setMusic(true); }}
          onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setLen(e.currentTarget.duration)}
          onDurationChange={(e) => setLen(e.currentTarget.duration)}
          onError={() => src && setFailed(true)}
        />
        <Title>{ui.songTitle}</Title>
        <div className="bg-ground p-4 text-panel" style={{ boxShadow: 'inset 0 0 0 3px #8A3A64' }}>
          <div className="flex items-end gap-4">
            <Picture image={invite.song.cover} alt={invite.song.title} className="h-[132px] w-[132px] shrink-0 overflow-hidden border-[3px] border-pink" />
            <div className="flex h-[132px] flex-1 items-end gap-[3px]" aria-hidden>
              {Array.from({ length: 10 }, (_, i) => <i key={i} className={`eq flex-1 ${playing ? '' : 'off'}`} style={{ height: `${46 + ((i * 37) % 54)}%`, animationDuration: `${0.42 + ((i * 13) % 7) * 0.07}s`, animationDelay: `-${(i * 0.17) % 1}s`, background: 'repeating-linear-gradient(0deg, #F48FB8 0 6px, transparent 6px 8px)' }} />)}
            </div>
          </div>
          <h3 className="serif m-0 mt-4 text-[27px] font-bold leading-none">{invite.song.title}</h3>
          <p className="m-0 mt-2 text-[19px] leading-tight text-[#FBC3D9]">{failed ? ui.songError : invite.song.note}</p>
          <div className="relative mt-4 h-8">
            <div className="absolute inset-x-0 top-2 flex h-4 gap-[2px]" aria-hidden>
              {Array.from({ length: SEGMENTS }, (_, i) => <i key={i} className="flex-1" style={{ background: i < filled ? '#F48FB8' : '#5A3D54' }} />)}
            </div>
            <input type="range" min={0} max={len || 1} step={0.1} value={now} aria-label={ui.seek} aria-valuetext={time(now)} data-testid="seek" className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0" style={{ touchAction: 'none' }} onChange={(e) => seek(+e.target.value)} />
          </div>
          <div className="pixel flex justify-between text-[9px]"><span>{time(now)}</span><span>{time(len)}</span></div>
        </div>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button type="button" className="btn quiet flex items-center gap-1 !px-3 !text-[10px]" aria-label={ui.back10} data-testid="back10" onClick={() => seek(now - 10)}><Icon i={6} size={22} />10</button>
          <button type="button" className="btn grid !h-[64px] !w-[72px] place-items-center !p-0" aria-label={playing ? ui.pause : ui.play} data-testid="play" disabled={!src} onClick={toggle}><Icon i={playing ? 3 : 2} size={34} /></button>
          <button type="button" className="btn quiet flex items-center gap-1 !px-3 !text-[10px]" aria-label={ui.forward10} data-testid="fwd10" onClick={() => seek(now + 10)}>10<Icon i={7} size={22} /></button>
        </div>
        <Back onClick={onClose} />
      </div>
    </Modal>
  );
}

/* --------------------------------------------------------------- letter */

function Letter({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<'closed' | 'open' | 'slide' | 'read'>(() => (reducedMotion() ? 'read' : 'closed'));
  useEffect(() => {
    if (phase === 'read') return;
    const t = [setTimeout(() => setPhase('open'), 700), setTimeout(() => setPhase('slide'), 1100), setTimeout(() => setPhase('read'), 2300)];
    return () => t.forEach(clearTimeout);
    // Runs once: the opening sequence.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase !== 'read')
    return (
      <Modal key="envelope" label={ui.letterTitle} onClose={onClose} testid="envelope">
        <button type="button" aria-label={ui.letterTitle} className="relative mx-auto block w-[290px] border-0 bg-transparent p-0" style={{ aspectRatio: '80 / 58' }} onClick={() => setPhase('read')}>
          {phase === 'closed' ? (
            <Sprite name="envelopeClosed" width="100%" />
          ) : (
            <>
              <Sprite name="envelopeBack" width="100%" className="absolute inset-0" />
              <motion.span aria-hidden className="absolute left-[9%] top-[36%] h-[58%] w-[82%] border-2 border-plum bg-[#FFFAF3]" initial={{ y: 0 }} animate={{ y: phase === 'slide' ? -118 : 0 }} transition={{ duration: 0.95, ease: 'easeInOut' }}>
                {[0, 1, 2, 3, 4].map((i) => <i key={i} className="mx-5 mt-4 block h-[3px] bg-[#F3BBD2]" style={{ width: i === 4 ? '40%' : undefined }} />)}
              </motion.span>
              <Sprite name="envelopeFront" width="100%" className="absolute inset-0" />
            </>
          )}
        </button>
      </Modal>
    );
  return <Paper onClose={onClose} />;
}

function Paper({ onClose }: { onClose: () => void }) {
  const { shown, rest, done, finish } = useTypewriter(invite.letter, 34);
  const box = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  // Follow the pen while it writes, unless the reader is dragging the paper.
  const held = useRef(false);
  useEffect(() => {
    const b = box.current, e = end.current;
    if (!b || !e || done || held.current) return;
    const y = e.offsetTop + 60 - b.clientHeight;
    if (y > b.scrollTop) b.scrollTop = y;
  }, [shown, done]);
  return (
    <Modal key="letter" label={ui.letterTitle} onClose={onClose} testid="letter">
      <div className="panel p-5">
        <Title>{ui.letterTitle}</Title>
        <div
          ref={box}
          data-testid="paper"
          data-done={done}
          className="scroll relative h-[52dvh] max-h-[470px] whitespace-pre-line border-2 border-pink px-5 py-3 font-serif text-[21px] font-semibold leading-[30px]"
          style={{ background: 'repeating-linear-gradient(#FFFAF3 0 29px, #F9D9E6 29px 30px) 0 12px local' }}
          onPointerDown={() => { held.current = true; }}
          onClick={finish}
        >
          {shown}
          <span ref={end} className="cursor" style={done ? { visibility: 'hidden' } : undefined} />
          <span className="invisible">{rest}</span>
        </div>
        <Back onClick={onClose} />
      </div>
    </Modal>
  );
}
