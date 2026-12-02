import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { haptic } from './actions';

interface Rest {
  endsAt: number;
  total: number;
  label: string;
}

interface RestApi {
  start: (seconds: number, label: string) => void;
  /** The running rest, if any, with milliseconds left. */
  current?: { label: string; left: number; total: number };
  addTime: () => void;
  skip: () => void;
}

const Ctx = createContext<RestApi>({ start: () => {}, addTime: () => {}, skip: () => {} });
export const useRest = () => useContext(Ctx);

const KEY = 'pantheon.rest';
const load = (): Rest | undefined => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Rest | null;
    return r && r.endsAt > Date.now() ? r : undefined;
  } catch {
    return undefined;
  }
};
const save = (r?: Rest) => {
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r));
    else localStorage.removeItem(KEY);
  } catch {
    /* in memory only */
  }
};

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Rest timer. It counts to a fixed end time, so it stays right while the screen is locked
 * or the app is in the background, and it survives a reload.
 */
/** Two soft rising tones. The audio context is created on the tap that starts the rest (browsers require a gesture). */
let audio: AudioContext | undefined;
function primeAudio() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch {
    audio = undefined;
  }
}
function chime() {
  if (!audio) return;
  const now = audio.currentTime;
  [880, 1320].forEach((hz, i) => {
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.type = 'sine';
    osc.frequency.value = hz;
    const t = now + i * 0.16;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain).connect(audio!.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  });
}

export function RestTimerProvider({ enabled, sound, children }: { enabled: boolean; sound: boolean; children: ReactNode }) {
  const [rest, setRest] = useState<Rest | undefined>(load);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!rest) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= rest.endsAt) {
        haptic([60, 80, 60]);
        if (sound) chime();
        setRest(undefined);
        save(undefined);
      }
    }, 250);
    return () => clearInterval(t);
  }, [rest, sound]);

  const set = (r?: Rest) => {
    setRest(r);
    save(r);
    setNow(Date.now());
  };
  const left = rest ? rest.endsAt - now : 0;
  const api: RestApi = {
    start: (seconds, label) => {
      if (!enabled || seconds <= 0) return;
      if (sound) primeAudio();
      set({ endsAt: Date.now() + seconds * 1000, total: seconds, label });
    },
    current: rest ? { label: rest.label, left, total: rest.total * 1000 } : undefined,
    addTime: () => rest && set({ ...rest, endsAt: rest.endsAt + 30_000, total: rest.total + 30 }),
    skip: () => set(undefined),
  };

  return (
    <Ctx.Provider value={api}>
      {children}
      <RestBar />
    </Ctx.Provider>
  );
}

/** The running rest timer. Rendered above the tab bar, and again inside open sheets (which cover the page). */
export function RestBar({ inline = false }: { inline?: boolean }) {
  const { current, addTime, skip } = useRest();
  if (!current) return null;
  return (
    <div className={inline ? 'rest rest-inline' : 'rest'} role="timer" aria-live="off" aria-label={`Rest ${mmss(current.left)} left`}>
      <span className="rest-bar" style={{ transform: `scaleX(${Math.max(0, current.left / current.total)})` }} aria-hidden />
      <span className="rest-time tnum">{mmss(current.left)}</span>
      <span className="rest-label">Rest · {current.label}</span>
      <button type="button" className="rest-btn" onClick={addTime}>+30 s</button>
      <button type="button" className="rest-btn" onClick={skip}>Skip</button>
    </div>
  );
}
