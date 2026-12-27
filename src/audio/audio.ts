/** All sound is synthesised here with WebAudio: looping chiptune, effects, and the fallback song. */

type Wave = OscillatorType;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

function note(c: BaseAudioContext, out: AudioNode, m: number, at: number, len: number, vol: number, wave: Wave, slide = 0) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(hz(m), at);
  if (slide) o.frequency.exponentialRampToValueAtTime(hz(m + slide), at + len);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + len + 0.02);
}

/* Original loop, D major pentatonic colours. One entry per eighth note, 0 = rest. */
const LEAD = [
  78, 0, 81, 0, 83, 81, 78, 0, 76, 0, 78, 0, 73, 0, 0, 0,
  74, 0, 78, 0, 81, 0, 78, 76, 74, 0, 73, 0, 71, 0, 0, 0,
  78, 0, 81, 0, 85, 83, 81, 0, 83, 0, 81, 78, 76, 0, 0, 0,
  74, 76, 78, 0, 76, 0, 73, 0, 74, 0, 0, 0, 0, 0, 0, 0,
];
const CHORDS = [[50, 62, 66, 69], [45, 61, 64, 69], [43, 59, 62, 67], [47, 62, 66, 71], [50, 62, 66, 69], [52, 59, 64, 67], [43, 59, 62, 67], [50, 62, 66, 69]];
const EIGHTH = 0.29;

class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private step = 0;
  private next = 0;
  private wantMusic = true;
  muted = false;

  /** Must be called from a tap. Safe to call repeatedly. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC());
      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(c.destination);
      this.music = c.createGain();
      this.music.gain.value = this.wantMusic ? 1 : 0;
      const soft = c.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 2200;
      this.music.connect(soft).connect(this.master);
      this.next = c.currentTime + 0.1;
      window.setInterval(() => this.schedule(), 60);
      document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend() : c.resume()));
    }
    if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume();
  }

  private schedule() {
    const c = this.ctx!;
    if (c.state !== 'running') return;
    if (this.next < c.currentTime - 0.2) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.25) {
      if (this.wantMusic) {
        const i = this.step;
        const chord = CHORDS[i >> 3];
        const s = i % 8;
        if (LEAD[i]) note(c, this.music, LEAD[i], this.next, EIGHTH * 1.7, 0.05, 'square');
        note(c, this.music, chord[1 + ([0, 1, 2, 1][s % 4])], this.next, EIGHTH * 1.2, 0.035, 'triangle');
        if (s === 0 || s === 4) note(c, this.music, chord[0], this.next, EIGHTH * 3.2, 0.11, 'triangle');
        this.step = (i + 1) % LEAD.length;
      }
      this.next += EIGHTH;
    }
  }

  setMusic(on: boolean) {
    this.wantMusic = on;
    if (this.ctx) this.music.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.08);
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.02);
  }

  private fx(notes: [number, number, number, number, Wave, number?][]) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.muted) return;
    for (const [m, at, len, vol, wave, slide] of notes) note(c, this.master, m, c.currentTime + at, len, vol, wave, slide);
  }

  jump() { this.fx([[69, 0, 0.16, 0.07, 'square', 12]]); }
  tap() { this.fx([[79, 0, 0.06, 0.05, 'square']]); }
  blip() { this.fx([[76 + Math.random() * 3, 0, 0.03, 0.018, 'square']]); }
  dodge() { this.fx([[74, 0, 0.14, 0.06, 'square', -9]]); }
  collect() { this.fx([74, 78, 81, 86, 90, 93].map((m, i) => [m, i * 0.065, 0.3, 0.07, 'square'])); }
  win() {
    this.fx([[74, 0, 0.18, 0.08, 'square'], [74, 0.16, 0.12, 0.08, 'square'], [78, 0.3, 0.2, 0.08, 'square'], [81, 0.46, 0.2, 0.08, 'square'],
      [86, 0.62, 0.9, 0.08, 'square'], [81, 0.62, 0.9, 0.05, 'triangle'], [78, 0.62, 0.9, 0.05, 'triangle'], [50, 0.62, 0.9, 0.12, 'triangle']]);
  }
}

export const sound = new Sound();

/* ------------------------------------------- fallback song for the SONG gift */

const SONG = [
  66, 0, 69, 0, 74, 0, 73, 0, 69, 0, 0, 0, 66, 0, 64, 0,
  62, 0, 66, 0, 71, 0, 69, 0, 66, 0, 0, 0, 0, 0, 64, 66,
  67, 0, 71, 0, 74, 0, 76, 0, 73, 0, 0, 0, 69, 0, 71, 0,
  74, 0, 73, 0, 71, 0, 64, 0, 69, 0, 0, 0, 0, 0, 0, 0,
];
const SONG_CHORDS = [[50, 57, 62], [54, 57, 61], [47, 54, 62], [54, 57, 61], [43, 50, 59], [45, 52, 61], [52, 55, 59], [45, 52, 57]];

let songUrl: Promise<string> | null = null;

/** Renders an original ~40s music-box tune to a WAV blob, so it plays, pauses and seeks like a real file. */
export const placeholderSong = () => (songUrl ??= renderSong().catch((e) => { songUrl = null; throw e; }));

async function renderSong() {
  const beat = 0.3, rate = 22050, steps = SONG.length * 2;
  const c = new OfflineAudioContext(1, Math.ceil(rate * (steps * beat + 2.5)), rate);
  const out = c.createGain();
  out.gain.value = 0.85;
  out.connect(c.destination);
  for (let i = 0; i < steps; i++) {
    const t = i * beat, s = i % SONG.length, again = i >= SONG.length;
    const m = SONG[s];
    if (m) {
      note(c, out, m + 12, t, 1.5, 0.22, 'sine');
      note(c, out, m + 24, t, 0.5, 0.06, 'sine');
    }
    const ch = SONG_CHORDS[s >> 3];
    if (s % 8 === 0) note(c, out, ch[0], t, 2.4, 0.2, 'triangle');
    if (again ? s % 2 === 0 : s % 4 === 2) note(c, out, ch[1 + ((s >> 1) % 2)] + 12, t, 1.1, 0.08, 'triangle');
  }
  note(c, out, 86, steps * beat, 2.2, 0.18, 'sine');
  note(c, out, 50, steps * beat, 2.2, 0.2, 'triangle');
  const pcm = (await c.startRendering()).getChannelData(0);

  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
  return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }));
}
