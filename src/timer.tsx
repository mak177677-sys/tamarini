import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

// —— الصوت والاهتزاز ——
let ac: AudioContext | null = null;
export function unlockAudio() {
  try {
    ac ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    // نغمة صامتة قصيرة لفتح الصوت في iOS
    const o = ac.createOscillator(), g = ac.createGain();
    g.gain.value = 0; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.01);
  } catch { /* لا شيء */ }
}
export function alarm() {
  navigator.vibrate?.([300, 150, 300, 150, 500]);
  if (!ac) return;
  const t0 = ac.currentTime;
  [0, 0.35, 0.7].forEach((dt, i) => {
    const o = ac!.createOscillator(), g = ac!.createGain();
    o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t0 + dt);
    g.gain.exponentialRampToValueAtTime(0.5, t0 + dt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.28);
    o.connect(g).connect(ac!.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.3);
  });
}

// —— إبقاء الشاشة مضاءة ——
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock: any = null, dead = false;
    const get = async () => {
      try { if (document.visibilityState === 'visible') lock = await (navigator as any).wakeLock.request('screen'); } catch { /* غير مدعوم */ }
      if (dead) lock?.release?.();
    };
    get();
    const onVis = () => { if (document.visibilityState === 'visible') get(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { dead = true; document.removeEventListener('visibilitychange', onVis); lock?.release?.(); };
  }, [active]);
}

// —— مؤقت الراحة ——
interface TimerState { endAt: number; total: number; label: string }
interface Api { start: (sec: number, label: string) => void; running: boolean }
const Ctx = createContext<Api>({ start: () => {}, running: false });
export const useRest = () => useContext(Ctx);

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export function RestProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<TimerState | null>(null);
  const [now, setNow] = useState(Date.now());
  const [doneMsg, setDoneMsg] = useState(false);
  const fired = useRef(false);

  const start = useCallback((sec: number, label: string) => {
    unlockAudio();
    fired.current = false; setDoneMsg(false);
    setT({ endAt: Date.now() + sec * 1000, total: sec, label });
  }, []);

  useEffect(() => {
    if (!t) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [t]);

  const left = t ? Math.ceil((t.endAt - now) / 1000) : 0;
  useEffect(() => {
    if (t && left <= 0 && !fired.current) {
      fired.current = true; alarm(); setDoneMsg(true); setT(null);
      setTimeout(() => setDoneMsg(false), 4000);
    }
  }, [t, left]);

  useWakeLock(!!t);

  return (
    <Ctx.Provider value={{ start, running: !!t }}>
      {children}
      {t && (
        <div className="restbar" role="timer" aria-live="polite">
          <div className="restbar-prog" style={{ width: `${Math.max(0, Math.min(100, (left / t.total) * 100))}%` }} />
          <div className="restbar-in">
            <div className="restbar-txt">
              <small>راحة · {t.label}</small>
              <b className="num">{mmss(left)}</b>
            </div>
            <button className="btn ghost" onClick={() => setT({ ...t, endAt: t.endAt + 30000, total: t.total + 30 })}>+30 ث</button>
            <button className="btn danger" onClick={() => setT(null)}>إيقاف</button>
          </div>
        </div>
      )}
      {doneMsg && <div className="restbar done" onClick={() => setDoneMsg(false)}><div className="restbar-in"><b>انتهت الراحة – ابدأ المجموعة التالية 💪</b></div></div>}
    </Ctx.Provider>
  );
}

/** مؤقت ثبات تنازلي (للبلانك والاستطالات) */
export function HoldTimer({ seconds, onDone, label = 'ابدأ المؤقت' }: { seconds: number; onDone?: (sec: number) => void; label?: string }) {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endAt) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [endAt]);
  const left = endAt ? Math.ceil((endAt - now) / 1000) : seconds;
  useEffect(() => {
    if (endAt && left <= 0) { alarm(); setEndAt(null); onDone?.(seconds); }
  }, [endAt, left, seconds, onDone]);
  useWakeLock(!!endAt);
  if (!endAt) return <button className="btn hold" onClick={() => { unlockAudio(); setNow(Date.now()); setEndAt(Date.now() + seconds * 1000); }}>⏱ {label} <span className="num">{seconds}</span> ث</button>;
  return (
    <button className="btn hold running" onClick={() => setEndAt(null)}>
      <span className="num big">{left}</span> ث · اضغط للإيقاف
    </button>
  );
}
