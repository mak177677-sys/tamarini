import type { Move } from '../data/program';
import { HoldTimer } from '../timer';
import { ImageSwap, VideoBtn } from './ImageSwap';

export function MoveCard({ m }: { m: Move }) {
  return (
    <div className="move">
      <ImageSwap file={m.key} alt={m.nameAr} compact />
      <div className="move-b">
        <h4>{m.nameAr}</h4>
        <div className="en" dir="ltr">{m.nameEn}</div>
        <div className="dose num">{m.dose}</div>
        <ul className="steps">{m.steps.map((t, i) => <li key={i}>{t}</li>)}</ul>
        <div className="row-btns">
          {m.holdSec && <HoldTimer seconds={m.holdSec} label="ابدأ" />}
          <VideoBtn q={m.nameEn} small />
        </div>
      </div>
    </div>
  );
}
