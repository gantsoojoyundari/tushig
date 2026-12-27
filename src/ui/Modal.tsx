import { motion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { Layer } from './Layer';

/** Full-stage overlay. Escape calls onClose; focus moves inside while open. */
export function Modal({ label, onClose, children, testid }: { label: string; onClose?: () => void; children: ReactNode; testid?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current?.(); }
      if (e.key !== 'Tab') return;
      const all = ref.current!.querySelectorAll<HTMLElement>('button, input');
      if (!all.length) return;
      const first = all[0], last = all[all.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const el = ref.current!;
    el.addEventListener('keydown', key);
    return () => { el.removeEventListener('keydown', key); before?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <Layer
      ref={ref}
      role="dialog"
      aria-modal
      aria-label={label}
      tabIndex={-1}
      data-testid={testid}
      className="scroll absolute inset-0 z-20 bg-ground/55 px-5 outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="grid min-h-full items-center" style={{ paddingTop: 'calc(var(--top) + 48px)', paddingBottom: 'calc(var(--bottom) + 8px)' }}>
        <motion.div className="min-w-0" initial={{ scale: 0.85, y: 24 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
          {children}
        </motion.div>
      </div>
    </Layer>
  );
}
