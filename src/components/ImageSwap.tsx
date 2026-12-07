import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export const img = (file: string, i: 0 | 1) => `${import.meta.env.BASE_URL}img/${file}_${i}.jpg`;
export const ytUrl = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q + ' proper form')}`;

export function VideoBtn({ q, small }: { q: string; small?: boolean }) {
  return <a className={`btn video ${small ? 'sm' : ''}`} href={ytUrl(q)} target="_blank" rel="noopener noreferrer">▶ فيديو</a>;
}

/** صورتا البداية والنهاية تتبدلان بتلاشٍ تدريجي كل 1.8 ثانية */
export function ImageSwap({ file, alt, compact }: { file: string; alt: string; compact?: boolean }) {
  const [i, setI] = useState<0 | 1>(0);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x ? 0 : 1)), 1800);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <div className={`swap ${compact ? 'compact' : ''}`}>
        {([0, 1] as const).map((n) => (
          <figure key={n} className={`swap-f ${i === n ? 'on' : ''}`} aria-hidden={i !== n}>
            <img src={img(file, n)} alt={`${alt} – ${n ? 'النهاية' : 'البداية'}`} loading="lazy" decoding="async" width={640} height={430} />
            <span className="badge">{n ? '٢ النهاية' : '١ البداية'}</span>
          </figure>
        ))}
        <button className="zoom" onClick={() => setZoom(true)} aria-label="تكبير">⤢</button>
      </div>
      {zoom && createPortal(
        <div className="modal" onClick={() => setZoom(false)} role="dialog" aria-label={alt}>
          <div className="modal-in" onClick={(e) => e.stopPropagation()}>
            <div className="modal-h"><b>{alt}</b><button className="btn ghost sm" onClick={() => setZoom(false)}>إغلاق ✕</button></div>
            <div className="pair">
              {([0, 1] as const).map((n) => (
                <figure key={n}>
                  <img src={img(file, n)} alt={`${alt} – ${n ? 'النهاية' : 'البداية'}`} />
                  <span className="badge">{n ? '٢ النهاية' : '١ البداية'}</span>
                </figure>
              ))}
            </div>
          </div>
        </div>, document.body)}
    </>
  );
}
