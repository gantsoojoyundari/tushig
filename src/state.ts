const STAGES = ['intro', 'round1', 'reward1', 'round2', 'reward2', 'round3', 'reward3', 'climb', 'final', 'question', 'celebrate', 'summary'] as const;
export type Stage = (typeof STAGES)[number];

export interface Save {
  stage: Stage;
  /** Indexes of the bonus gifts already opened */
  opened: number[];
  muted: boolean;
}

const KEY = 'sakura-invite:v1';
const fresh: Save = { stage: 'intro', opened: [], muted: false };

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (!s || !STAGES.includes(s.stage as Stage)) return fresh;
    return { stage: s.stage as Stage, opened: Array.isArray(s.opened) ? s.opened.filter((n) => n >= 0 && n < 3) : [], muted: !!s.muted };
  } catch {
    return fresh; // private mode or blocked storage
  }
}

export function save(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* progress just won't survive a refresh */ }
}
