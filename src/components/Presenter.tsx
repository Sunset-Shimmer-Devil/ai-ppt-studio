import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, StickyNote } from 'lucide-react';
import type { Deck, Theme } from '../../shared/types';
import { SlideView } from './SlideView';

export function Presenter({
  deck,
  theme,
  startIndex,
  onClose,
}: {
  deck: Deck;
  theme: Theme;
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(Math.min(startIndex, deck.slides.length - 1));
  const [showNotes, setShowNotes] = useState(false);
  const slide = deck.slides[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setIndex((i) => Math.min(deck.slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        onClose();
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deck.slides.length, onClose]);

  return (
    <div className="presenter">
      <div className="pres-top">
        <span className="pres-brand">SLIDECRAFT</span>
        <span className="pres-hint">
          ← → 翻页 · N 备注 · Esc 退出
        </span>
        <button className="pres-close" onClick={onClose} aria-label="退出演示">
          <X size={16} />
        </button>
      </div>
      <div className="pres-stage" onClick={() => setIndex((i) => Math.min(deck.slides.length - 1, i + 1))}>
        <div className="pres-slide">
          <SlideView slide={slide} theme={theme} deck={deck} index={index} total={deck.slides.length} />
        </div>
      </div>
      <div className="pres-controls" onClick={(e) => e.stopPropagation()}>
        <button className="pres-arrow" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
          <ChevronLeft size={18} />
        </button>
        <span className="pres-page mono">
          {String(index + 1).padStart(2, '0')} / {String(deck.slides.length).padStart(2, '0')}
        </span>
        <div className="pres-progress">
          {deck.slides.map((_, i) => (
            <i key={i} className={i <= index ? 'is-on' : ''} onClick={() => setIndex(i)} />
          ))}
        </div>
        <button
          className={`pres-note-toggle ${showNotes ? 'is-on' : ''}`}
          onClick={() => setShowNotes((v) => !v)}
          title="备注 (N)"
        >
          <StickyNote size={15} />
        </button>
        <button
          className="pres-arrow"
          onClick={() => setIndex((i) => Math.min(deck.slides.length - 1, i + 1))}
          disabled={index === deck.slides.length - 1}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      {showNotes && (
        <div className="pres-notes">
          <span>备注</span>
          <p>{slide.note || '这一页还没有备注。回到编辑器，在「备注」里写下讲法。'}</p>
        </div>
      )}
    </div>
  );
}
