import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { preload } from './assets/loader';
import { sound } from './audio/audio';
import { invite } from './config/invite';
import type { RoundNo } from './game/level';
import { Gift } from './gifts/Gifts';
import { Celebration, FinalDialog, Intro, Loading, Question, RewardModal, Summary } from './screens/Screens';
import { GameScreen } from './screens/GameScreen';
import { load, save, type Save, type Stage } from './state';
import { Background, HeartConfetti } from './ui/Background';
import { Icon } from './ui/Sprite';

/** Which round the canvas shows during each in-game stage. */
const GAME: Partial<Record<Stage, { round: RoundNo; taken: boolean; spawn: 'start' | 'item' | 'top' }>> = {
  round1: { round: 1, taken: false, spawn: 'start' },
  reward1: { round: 1, taken: true, spawn: 'item' },
  round2: { round: 2, taken: false, spawn: 'start' },
  reward2: { round: 2, taken: true, spawn: 'item' },
  round3: { round: 3, taken: false, spawn: 'start' },
  reward3: { round: 3, taken: true, spawn: 'item' },
  climb: { round: 3, taken: true, spawn: 'item' },
  final: { round: 3, taken: true, spawn: 'top' },
};
const AFTER_REWARD: Partial<Record<Stage, Stage>> = { reward1: 'round2', reward2: 'round3', reward3: 'climb' };

const refs = [invite.senderAvatar, invite.song.cover, ...invite.rounds.flatMap((r) => [r.itemImage, r.rewardIcon]), ...invite.photos.map((p) => p.image)];

export function App() {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<Save>(load);
  const [gift, setGift] = useState<number | null>(null);
  const [confetti, setConfetti] = useState(false);
  const { stage, opened, muted } = state;

  const go = useCallback((s: Stage) => setState((p) => ({ ...p, stage: s })), []);
  useEffect(() => save(state), [state]);
  useEffect(() => sound.setMuted(muted), [muted]);

  useEffect(() => {
    let alive = true;
    void preload(refs, JSON.stringify(invite), (p) => alive && setProgress(p)).then(() => alive && setReady(true));
    // Browsers only allow audio after a gesture; this also revives it after a refresh or a phone call.
    const wake = () => sound.unlock();
    const stop = (e: Event) => e.preventDefault();
    addEventListener('pointerup', wake);
    addEventListener('keydown', wake);
    document.addEventListener('gesturestart', stop);
    document.addEventListener('contextmenu', stop);
    return () => {
      alive = false;
      removeEventListener('pointerup', wake);
      removeEventListener('keydown', wake);
      document.removeEventListener('gesturestart', stop);
      document.removeEventListener('contextmenu', stop);
    };
  }, []);

  const game = GAME[stage];
  const reward = stage.startsWith('reward') ? +stage.slice(-1) - 1 : null;
  const playing = stage === 'round1' || stage === 'round2' || stage === 'round3' || stage === 'climb';

  return (
    <MotionConfig reducedMotion="user">
      <main className="stage" data-stage={ready ? stage : 'loading'}>
        {ready && (
          <>
            <Background blurred={reward !== null || gift !== null} />
            <AnimatePresence>
              {stage === 'intro' && <Intro key="intro" onStart={() => go('round1')} />}
              {game && (
                <GameScreen
                  key={`game${game.round}`}
                  round={game.round}
                  itemTaken={game.taken}
                  spawn={game.spawn}
                  mode={playing ? 'play' : stage === 'final' ? 'idle' : 'frozen'}
                  blurred={reward !== null}
                  onCollected={() => go(`reward${game.round}` as Stage)}
                  onReached={() => go('final')}
                />
              )}
              {reward !== null && <RewardModal key={stage} index={reward} onNext={() => go(AFTER_REWARD[stage]!)} />}
              {stage === 'final' && <FinalDialog key="final" onNext={() => go('question')} />}
              {stage === 'question' && <Question key="question" onYes={() => { setConfetti(true); go('celebrate'); }} />}
              {stage === 'celebrate' && <Celebration key="celebrate" onNext={() => go('summary')} />}
              {stage === 'summary' && (
                <Summary key="summary" opened={opened} onGift={setGift} onReplay={() => { setConfetti(false); setState((p) => ({ ...p, stage: 'intro', opened: [] })); }} />
              )}
              {gift !== null && (
                <Gift key={`gift${gift}`} index={gift} muted={muted} onClose={() => setGift(null)} onOpened={() => setState((p) => (p.opened.includes(gift) ? p : { ...p, opened: [...p.opened, gift] }))} />
              )}
            </AnimatePresence>
            {confetti && <HeartConfetti />}
            <button
              type="button"
              data-testid="mute"
              aria-label={muted ? invite.ui.unmute : invite.ui.mute}
              className="absolute right-3 z-50 grid h-11 w-11 place-items-center border-[3px] border-plum bg-panel active:translate-y-[3px]"
              style={{ top: 'var(--top)' }}
              onClick={(e) => { e.currentTarget.blur(); setState((p) => ({ ...p, muted: !p.muted })); }}
            >
              <Icon i={muted ? 5 : 4} size={24} />
            </button>
          </>
        )}
        <AnimatePresence>{!ready && <Loading key="loading" progress={progress} />}</AnimatePresence>
      </main>
      <div className="rotate">{invite.ui.rotate}</div>
    </MotionConfig>
  );
}
