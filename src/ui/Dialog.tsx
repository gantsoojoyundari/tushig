import { motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { sound } from '../audio/audio';
import type { ImageRef } from '../config/invite';
import { Portrait, reducedMotion } from './Sprite';

export function useTypewriter(text: string, speed = 38, active = true) {
  const chars = useRef<string[]>([]);
  chars.current = Array.from(text);
  const [n, setN] = useState(() => (reducedMotion() ? chars.current.length : 0));
  const done = n >= chars.current.length;
  useEffect(() => {
    if (!active || done) return;
    const id = setTimeout(() => {
      if (n % 3 === 0 && chars.current[n]?.trim()) sound.blip();
      setN(n + 1);
    }, speed);
    return () => clearTimeout(id);
  }, [n, done, active, speed]);
  const finish = useCallback(() => setN(chars.current.length), []);
  return { shown: chars.current.slice(0, n).join(''), rest: chars.current.slice(n).join(''), done, finish };
}

interface Props {
  text: string;
  name: string;
  portrait: ImageRef;
  /** Called on tap once the text is complete */
  onNext?: () => void;
  nextLabel?: string;
  children?: ReactNode;
}

/** RPG dialog: typewriter text on the left, framed portrait and name plate on the right. */
export function Dialog({ text, name, portrait, onNext, nextLabel }: Props) {
  const { shown, rest, done, finish } = useTypewriter(text);
  const tap = () => {
    if (!done) finish();
    else if (onNext) { sound.tap(); onNext(); }
  };
  return (
    <motion.button
      type="button"
      onClick={tap}
      data-testid="dialog"
      data-done={done}
      aria-label={done && nextLabel ? `${text} ${nextLabel}` : text}
      className="panel flex w-full items-start gap-2 p-4 text-left"
      initial={{ y: 60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 60, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
    >
      <span className="relative min-h-[118px] flex-1 pb-4 text-[21px] leading-[1.22]" aria-hidden>
        {shown}
        <span className="cursor" />
        {/* Keeps the box from resizing while typing */}
        <span className="invisible">{rest}</span>
        {done && onNext && <span className="nudge absolute -bottom-1 right-1 text-hot">▼</span>}
      </span>
      <Portrait image={portrait} name={name} width={96} />
    </motion.button>
  );
}
