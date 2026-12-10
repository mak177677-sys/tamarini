import { useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { qualityLabel, type Channel, type Db } from './data';

type Props = {
  channel: Channel;
  db: Db;
  fav: boolean;
  onFav: () => void;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
};

type State = 'loading' | 'playing' | 'error';

const pageSecure = location.protocol === 'https:';

export default function Player({ channel, db, fav, onFav, onClose, onStep }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [idx, setIdx] = useState(0);
  const [state, setState] = useState<State>('loading');
  const [copied, setCopied] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const stream = channel.streams[idx] ?? channel.streams[0];

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    let hls: Hls | null = null;
    let cancelled = false;
    let timer = 0;
    setState('loading');

    // صفحة https لا تستطيع تشغيل روابط http، فنجرّب النسخة الآمنة من نفس الرابط
    const url = pageSecure && stream.url.startsWith('http:') ? stream.url.replace(/^http:/, 'https:') : stream.url;

    const fail = () => {
      if (cancelled) return;
      // ننتقل تلقائياً للرابط البديل التالي إن وُجد
      if (idx + 1 < channel.streams.length) setIdx(idx + 1);
      else setState('error');
    };
    const ok = () => { if (!cancelled) { window.clearTimeout(timer); setState('playing'); } };
    video.addEventListener('playing', ok);
    video.addEventListener('error', fail);
    timer = window.setTimeout(fail, 20000);

    const isHls = /\.m3u8($|\?)/i.test(url) || !/\.(mp4|webm|mpd)($|\?)/i.test(url);
    const native = video.canPlayType('application/vnd.apple.mpegurl');

    if (isHls && !native) {
      import('hls.js').then(({ default: HlsCtor }) => {
        if (cancelled) return;
        if (!HlsCtor.isSupported()) { video.src = url; return; }
        hls = new HlsCtor({ enableWorker: true, lowLatencyMode: true, manifestLoadingMaxRetry: 1 });
        hls.on(HlsCtor.Events.ERROR, (_e, data) => { if (data.fatal) fail(); });
        hls.loadSource(url);
        hls.attachMedia(video);
        video.play().catch(() => {});
      });
    } else {
      video.src = url;
      video.play().catch(() => {});
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      video.removeEventListener('playing', ok);
      video.removeEventListener('error', fail);
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [stream, idx, attempt, channel.streams.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); onStep(1); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); onStep(-1); }
      else if (e.key === 'f') videoRef.current?.requestFullscreen?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onStep]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(stream.url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ }
  };

  const country = db.countries.get(channel.country);

  return (
    <section className="player" aria-label={`تشغيل ${channel.name}`}>
      <div className="stage">
        <video ref={videoRef} controls playsInline autoPlay />
        {state === 'loading' && <div className="overlay"><div className="spinner" /><span>جارٍ الاتصال بالبث…</span></div>}
        {state === 'error' && (
          <div className="overlay err">
            <strong>تعذّر تشغيل هذه القناة في المتصفح</strong>
            <span className="small">
              قد يكون البث متوقفاً، أو محجوباً في منطقتك، أو لا يسمح بالتشغيل من المواقع.
              يمكنك نسخ الرابط وفتحه في VLC أو أي مشغّل IPTV.
            </span>
            <div className="row">
              <button onClick={() => { setIdx(0); setAttempt((a) => a + 1); }}>إعادة المحاولة</button>
              <button onClick={copy}>{copied ? 'تم النسخ ✓' : 'نسخ رابط البث'}</button>
            </div>
          </div>
        )}
      </div>

      <div className="pinfo">
        <div className="ptitle">
          {channel.logo ? <img src={channel.logo} alt="" loading="lazy" /> : null}
          <div>
            <h2>{channel.name}</h2>
            <div className="meta">
              {country?.flag} {country?.name}
              {channel.languages.length > 0 && <> · {channel.languages.map((l) => db.languages.get(l) ?? l).join('، ')}</>}
              {channel.network && <> · {channel.network}</>}
            </div>
          </div>
        </div>
        <div className="row wrap">
          <button className="icon" onClick={() => onStep(-1)} title="القناة السابقة">▲</button>
          <button className="icon" onClick={() => onStep(1)} title="القناة التالية">▼</button>
          <button className={fav ? 'icon on' : 'icon'} onClick={onFav} title="المفضلة">{fav ? '★' : '☆'}</button>
          <button className="icon" onClick={copy} title="نسخ رابط البث">{copied ? '✓' : '⧉'}</button>
          {channel.website && <a className="btn icon" href={channel.website} target="_blank" rel="noreferrer noopener" title="موقع القناة">↗</a>}
          <button className="icon" onClick={onClose} title="إغلاق">✕</button>
        </div>
      </div>

      {channel.streams.length > 1 && (
        <div className="sources">
          <span className="small muted">مصادر البث:</span>
          {channel.streams.map((s, i) => (
            <button key={i} className={i === idx ? 'chip on' : 'chip'} onClick={() => setIdx(i)}>
              {i + 1}{qualityLabel(s.quality) && ` · ${qualityLabel(s.quality)}`}{s.title && s.title !== channel.name && ` · ${s.title}`}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
