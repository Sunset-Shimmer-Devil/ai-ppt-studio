import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { Deck, Metric, Milestone, Slide, SlideLayout, Theme } from '../../shared/types';
import { fitBulletSize, fitDisplayTitle, fitBodyTitle } from '../../shared/layouts';
import { heroScheme, normalScheme, schemeVars } from '../lib/theme';

interface EditableProps {
  value: string;
  onChange?: (v: string) => void;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
  onFocus?: () => void;
  as?: 'div' | 'span';
}

function Editable({ value, onChange, className = '', style, placeholder, onFocus, as = 'div' }: EditableProps) {
  const ref = useRef<HTMLElement | null>(null);
  const editable = Boolean(onChange);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerText !== value) {
      el.innerText = value;
    }
  }, [value]);

  const props = {
    ref: ref as any,
    className: `editable ${className}`,
    style,
    contentEditable: editable,
    suppressContentEditableWarning: true,
    spellCheck: false,
    'data-placeholder': placeholder || '',
    onFocus: () => onFocus?.(),
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      if (!onChange) return;
      const next = e.currentTarget.innerText.replace(/\u00a0/g, ' ').replace(/\n{2,}/g, '\n').trim();
      if (next !== value) onChange(next);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Escape') e.currentTarget.blur();
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.currentTarget.blur();
      }
    },
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
  };
  return as === 'span' ? <span {...props} /> : <div {...props} />;
}

export interface SlideViewProps {
  slide: Slide;
  theme: Theme;
  deck: Deck;
  index: number;
  total: number;
  editable?: boolean;
  onChange?: (patch: Partial<Slide>) => void;
  onFocus?: () => void;
  className?: string;
}

export function SlideView(props: SlideViewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const { theme } = props;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const styleVars = {
    ...schemeVars(normalScheme(theme)),
    '--display': theme.fonts.display,
    '--body': theme.fonts.body,
  } as CSSProperties;

  return (
    <div ref={ref} className={`slide-viewport ${props.className || ''}`}>
      <div
        className="slide-scaler"
        style={{ transform: `scale(${width ? width / 1280 : 0.0001})` }}
      >
        <SlideContent {...props} styleVars={styleVars} />
      </div>
    </div>
  );
}

function SlideContent({
  slide,
  theme,
  deck,
  index,
  total,
  editable,
  onChange,
  onFocus,
  styleVars,
}: SlideViewProps & { styleVars: CSSProperties }) {
  const hero = slide.layout === 'section' || slide.layout === 'closing';
  const scheme = hero ? heroScheme(theme) : normalScheme(theme);
  const vars = { ...schemeVars(scheme), '--display': theme.fonts.display, '--body': theme.fonts.body } as CSSProperties;
  const style = hero ? vars : styleVars;
  const patch = (p: Partial<Slide>) => onChange?.(p);
  const commit = editable ? patch : undefined;
  const page = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

  const chrome = slide.layout !== 'cover' && slide.layout !== 'closing' && (
    <footer className="s-footer">
      <span className="s-brand">
        <i />
        SLIDECRAFT
      </span>
      <span className="s-page">{page}</span>
    </footer>
  );

  const content = (() => {
    switch (slide.layout) {
      case 'cover':
        return <Cover slide={slide} deck={deck} index={index} total={total} commit={commit} onFocus={onFocus} />;
      case 'agenda':
        return <Agenda slide={slide} commit={commit} onFocus={onFocus} />;
      case 'section':
        return <Section slide={slide} index={index} commit={commit} onFocus={onFocus} />;
      case 'twoColumn':
        return <TwoColumn slide={slide} commit={commit} onFocus={onFocus} />;
      case 'quote':
        return <Quote slide={slide} commit={commit} onFocus={onFocus} />;
      case 'stats':
        return <Stats slide={slide} commit={commit} onFocus={onFocus} />;
      case 'timeline':
        return <Timeline slide={slide} commit={commit} onFocus={onFocus} />;
      case 'closing':
        return <Closing slide={slide} commit={commit} onFocus={onFocus} />;
      case 'bullets':
      default:
        return <Bullets slide={slide} commit={commit} onFocus={onFocus} />;
    }
  })();

  return (
    <section
      className={`slide s-${slide.layout} ${hero ? 's-hero' : ''} ${editable ? 'is-editable' : ''}`}
      style={style}
      onClick={onFocus}
    >
      {content}
      {chrome}
    </section>
  );
}

type Commit = ((patch: Partial<Slide>) => void) | undefined;

function Kicker({ text, commit, onFocus }: { text?: string; commit: Commit; onFocus?: () => void }) {
  if (!text && !commit) return null;
  return (
    <div className="s-kicker">
      <i />
      <Editable
        value={text || ''}
        onChange={commit ? (v) => commit({ kicker: v }) : undefined}
        placeholder="类别 / KICKER"
        onFocus={onFocus}
      />
    </div>
  );
}

function Cover({
  slide,
  deck,
  index,
  total,
  commit,
  onFocus,
}: {
  slide: Slide;
  deck: Deck;
  index: number;
  total: number;
  commit: Commit;
  onFocus?: () => void;
}) {
  const size = fitDisplayTitle(slide.title, 76);
  return (
    <>
      <div className="s-cover-brand">
        <i />
        <span>SLIDECRAFT</span>
      </div>
      <div className="s-cover-copy">
        <Editable
          className="s-kicker-text"
          value={slide.kicker || ''}
          onChange={commit ? (v) => commit({ kicker: v }) : undefined}
          placeholder="工作汇报 · 2026"
          onFocus={onFocus}
        />
        <Editable
          className="s-display s-cover-title"
          style={{ fontSize: size }}
          value={slide.title}
          onChange={commit ? (v) => commit({ title: v }) : undefined}
          placeholder="写下这场演示的主标题"
          onFocus={onFocus}
        />
        <div className="s-accent-rule" />
        <Editable
          className="s-sub s-cover-sub"
          value={slide.subtitle || ''}
          onChange={commit ? (v) => commit({ subtitle: v }) : undefined}
          placeholder="一句话说清楚它对听众的价值"
          onFocus={onFocus}
        />
      </div>
      <div className="s-cover-art" aria-hidden>
        <div className="s-orb s-orb-a" />
        <div className="s-orb s-orb-b" />
        <div className="s-orb s-orb-ring" />
        <div className="s-art-card">
          <span>AI GENERATED DECK</span>
          <strong>{new Date().getFullYear()} / 16:9</strong>
        </div>
      </div>
      <div className="s-cover-foot">
        <span>{deck.subtitle || 'SLIDECRAFT PRESENTS'}</span>
        <span className="s-page">
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>
    </>
  );
}

function Agenda({ slide, commit, onFocus }: { slide: Slide; commit: Commit; onFocus?: () => void }) {
  const items = slide.bullets.length ? slide.bullets : ['背景与判断', '方法与路径', '行动与下一步'];
  return (
    <>
      <Kicker text={slide.kicker} commit={commit} onFocus={onFocus} />
      <div className="s-agenda-grid">
        <div className="s-agenda-head">
          <Editable
            className="s-display s-title s-agenda-title"
            value={slide.title}
            onChange={commit ? (v) => commit({ title: v }) : undefined}
            placeholder="目录页标题"
            onFocus={onFocus}
          />
          <div className="s-agenda-tag">AGENDA</div>
        </div>
        <div className="s-agenda-list">
          {items.map((item, i) => (
            <div className="s-agenda-row" key={i}>
              <span className="s-agenda-num">{String(i + 1).padStart(2, '0')}</span>
              <Editable
                className="s-agenda-text"
                value={item}
                onChange={
                  commit
                    ? (v) => {
                        const next = [...items];
                        next[i] = v;
                        commit({ bullets: next });
                      }
                    : undefined
                }
                onFocus={onFocus}
              />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Section({ slide, index, commit, onFocus }: { slide: Slide; index: number; commit: Commit; onFocus?: () => void }) {
  const match = (slide.kicker || '').match(/(\d{1,2})/);
  const num = (match ? match[1] : String(index)).padStart(2, '0');
  return (
    <>
      <div className="s-section-num" aria-hidden>
        {num}
      </div>
      <Editable
        className="s-section-kicker"
        value={slide.kicker || ''}
        onChange={commit ? (v) => commit({ kicker: v }) : undefined}
        placeholder="01 / 背景"
        onFocus={onFocus}
      />
      <div className="s-accent-rule" />
      <Editable
        className="s-display s-section-title"
        style={{ fontSize: fitDisplayTitle(slide.title, 82) }}
        value={slide.title}
        onChange={commit ? (v) => commit({ title: v }) : undefined}
        placeholder="章节标题"
        onFocus={onFocus}
      />
      <Editable
        className="s-sub s-section-sub"
        value={slide.subtitle || ''}
        onChange={commit ? (v) => commit({ subtitle: v }) : undefined}
        placeholder="用一句话预告这一部分"
        onFocus={onFocus}
      />
    </>
  );
}

function Bullets({ slide, commit, onFocus }: { slide: Slide; commit: Commit; onFocus?: () => void }) {
  const items = slide.bullets.length ? slide.bullets : ['第一条要点', '第二条要点', '第三条要点'];
  const size = fitBulletSize(items);
  return (
    <>
      <Kicker text={slide.kicker} commit={commit} onFocus={onFocus} />
      <Editable
        className="s-display s-title s-title-main"
        style={{ fontSize: fitBodyTitle(slide.title, 54) }}
        value={slide.title}
        onChange={commit ? (v) => commit({ title: v }) : undefined}
        placeholder="这一页的结论"
        onFocus={onFocus}
      />
      <div className="s-list">
        {items.map((item, i) => (
          <div className="s-list-row" key={i}>
            <span className="s-list-num">{String(i + 1).padStart(2, '0')}</span>
            <Editable
              className="s-list-text"
              style={{ fontSize: size }}
              value={item}
              onChange={
                commit
                  ? (v) => {
                      const next = [...items];
                      next[i] = v;
                      commit({ bullets: next });
                    }
                  : undefined
              }
              onFocus={onFocus}
            />
          </div>
        ))}
      </div>
    </>
  );
}

function TwoColumn({ slide, commit, onFocus }: { slide: Slide; commit: Commit; onFocus?: () => void }) {
  const items = slide.bullets.length ? slide.bullets : ['第一条支撑', '第二条支撑', '第三条支撑'];
  const statement = slide.subtitle || '把复杂问题拆到足够小，答案往往会自己浮现。';
  return (
    <>
      <Kicker text={slide.kicker} commit={commit} onFocus={onFocus} />
      <div className="s-two">
        <div className="s-two-left">
          <Editable
            className="s-display s-title s-two-title"
            style={{ fontSize: fitBodyTitle(slide.title, 47) }}
            value={slide.title}
            onChange={commit ? (v) => commit({ title: v }) : undefined}
            placeholder="核心判断"
            onFocus={onFocus}
          />
          <div className="s-two-points">
            {items.map((item, i) => (
              <div className="s-two-point" key={i}>
                <i />
                <Editable
                  value={item}
                  onChange={
                    commit
                      ? (v) => {
                          const next = [...items];
                          next[i] = v;
                          commit({ bullets: next });
                        }
                      : undefined
                  }
                  onFocus={onFocus}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="s-core-card">
          <div className="s-core-label">CORE IDEA</div>
          <div className="s-core-quote">“</div>
          <Editable
            className="s-core-statement"
            style={{ fontSize: fitDisplayTitle(statement, 28) }}
            value={statement}
            onChange={commit ? (v) => commit({ subtitle: v }) : undefined}
            placeholder="一句核心结论"
            onFocus={onFocus}
          />
          <div className="s-core-rule" />
        </div>
      </div>
    </>
  );
}

function Quote({ slide, commit, onFocus }: { slide: Slide; commit: Commit; onFocus?: () => void }) {
  return (
    <>
      <div className="s-quote-mark" aria-hidden>
        “
      </div>
      <div className="s-quote-kicker">
        <Editable
          value={slide.kicker || 'A THOUGHT'}
          onChange={commit ? (v) => commit({ kicker: v }) : undefined}
          onFocus={onFocus}
        />
      </div>
      <Editable
        className="s-display s-quote-text"
        style={{ fontSize: fitDisplayTitle(slide.title, 50) }}
        value={slide.title}
        onChange={commit ? (v) => commit({ title: v }) : undefined}
        placeholder="写一句值得被记住的话"
        onFocus={onFocus}
      />
      <div className="s-quote-rule" />
      <Editable
        className="s-quote-by"
        value={slide.quoteBy || ''}
        onChange={commit ? (v) => commit({ quoteBy: v }) : undefined}
        placeholder="— 出处 / 立场"
        onFocus={onFocus}
      />
    </>
  );
}

function Stats({ slide, commit, onFocus }: { slide: Slide; commit: Commit; onFocus?: () => void }) {
  const metrics: Metric[] = slide.metrics?.length
    ? slide.metrics
    : [
        { value: '3', label: '个关键指标', note: '写下口径' },
        { value: '90', label: '天完成验证', note: '写下口径' },
        { value: '1', label: '个核心结论', note: '写下口径' },
      ];
  const update = (i: number, key: keyof Metric, v: string) => {
    const next = metrics.map((m, j) => (j === i ? { ...m, [key]: v } : m));
    commit?.({ metrics: next });
  };
  return (
    <>
      <Kicker text={slide.kicker} commit={commit} onFocus={onFocus} />
      <Editable
        className="s-display s-title s-title-main"
        style={{ fontSize: fitBodyTitle(slide.title, 54) }}
        value={slide.title}
        onChange={commit ? (v) => commit({ title: v }) : undefined}
        placeholder="这组数字说明了什么"
        onFocus={onFocus}
      />
      <div className="s-stats-grid">
        {metrics.slice(0, 3).map((m, i) => (
          <div className={`s-stat-card ${i === 0 ? 'is-accent' : ''}`} key={i}>
            <div className="s-stat-index">0{i + 1}</div>
            <Editable
              className="s-stat-value"
              value={m.value}
              onChange={commit ? (v) => update(i, 'value', v) : undefined}
              onFocus={onFocus}
            />
            <Editable
              className="s-stat-label"
              value={m.label}
              onChange={commit ? (v) => update(i, 'label', v) : undefined}
              onFocus={onFocus}
            />
            <Editable
              className="s-stat-note"
              value={m.note || ''}
              onChange={commit ? (v) => update(i, 'note', v) : undefined}
              placeholder="口径说明"
              onFocus={onFocus}
            />
          </div>
        ))}
      </div>
    </>
  );
}

function Timeline({ slide, commit, onFocus }: { slide: Slide; commit: Commit; onFocus?: () => void }) {
  const items: Milestone[] = slide.milestones?.length
    ? slide.milestones
    : [
        { when: '第 1 阶段', title: '开始', text: '完成标准' },
        { when: '第 2 阶段', title: '推进', text: '完成标准' },
        { when: '第 3 阶段', title: '复盘', text: '完成标准' },
      ];
  const update = (i: number, key: keyof Milestone, v: string) => {
    const next = items.map((m, j) => (j === i ? { ...m, [key]: v } : m));
    commit?.({ milestones: next });
  };
  return (
    <>
      <Kicker text={slide.kicker} commit={commit} onFocus={onFocus} />
      <Editable
        className="s-display s-title s-title-main"
        style={{ fontSize: fitBodyTitle(slide.title, 54) }}
        value={slide.title}
        onChange={commit ? (v) => commit({ title: v }) : undefined}
        placeholder="时间线标题"
        onFocus={onFocus}
      />
      <div className="s-timeline-grid" data-count={items.length}>
        <div className="s-timeline-line" />
        {items.map((m, i) => (
          <div className="s-timeline-col" key={i}>
            <div className="s-timeline-ghost">0{i + 1}</div>
            <Editable
              className="s-timeline-when"
              value={m.when}
              onChange={commit ? (v) => update(i, 'when', v) : undefined}
              onFocus={onFocus}
            />
            <div className="s-timeline-dot" />
            <Editable
              className="s-timeline-title"
              value={m.title}
              onChange={commit ? (v) => update(i, 'title', v) : undefined}
              onFocus={onFocus}
            />
            <Editable
              className="s-timeline-text"
              value={m.text || ''}
              onChange={commit ? (v) => update(i, 'text', v) : undefined}
              placeholder="完成标准"
              onFocus={onFocus}
            />
          </div>
        ))}
      </div>
    </>
  );
}

function Closing({ slide, commit, onFocus }: { slide: Slide; commit: Commit; onFocus?: () => void }) {
  return (
    <>
      <div className="s-closing-art" aria-hidden>
        <div className="s-closing-ring" />
        <span>Q&amp;A</span>
      </div>
      <Editable
        className="s-section-kicker"
        value={slide.kicker || 'THANK YOU'}
        onChange={commit ? (v) => commit({ kicker: v }) : undefined}
        onFocus={onFocus}
      />
      <div className="s-accent-rule" />
      <Editable
        className="s-display s-closing-title"
        style={{ fontSize: fitDisplayTitle(slide.title, 86) }}
        value={slide.title}
        onChange={commit ? (v) => commit({ title: v }) : undefined}
        placeholder="谢谢你的时间"
        onFocus={onFocus}
      />
      <Editable
        className="s-sub s-closing-sub"
        value={slide.subtitle || ''}
        onChange={commit ? (v) => commit({ subtitle: v }) : undefined}
        placeholder="一句邀请或行动号召"
        onFocus={onFocus}
      />
      {(slide.bullets[0] || commit) && (
        <>
          <div className="s-closing-rule" />
          <Editable
            className="s-closing-contact"
            value={slide.bullets[0] || ''}
            onChange={
              commit
                ? (v) => commit({ bullets: [v, ...slide.bullets.slice(1)] })
                : undefined
            }
            placeholder="联系方式 / 下一步"
            onFocus={onFocus}
          />
        </>
      )}
      <div className="s-closing-brand">SLIDECRAFT · MADE WITH AI</div>
    </>
  );
}

export function SlideThumb({
  slide,
  theme,
  deck,
  index,
  total,
  selected,
  onClick,
}: {
  slide: Slide;
  theme: Theme;
  deck: Deck;
  index: number;
  total: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button className={`thumb ${selected ? 'is-selected' : ''}`} onClick={onClick} type="button">
      <span className="thumb-num">{String(index + 1).padStart(2, '0')}</span>
      <span className="thumb-canvas">
        <SlideView slide={slide} theme={theme} deck={deck} index={index} total={total} />
      </span>
    </button>
  );
}

export function LayoutIcon({ layout }: { layout: SlideLayout }) {
  const map: Record<SlideLayout, ReactNode> = {
    cover: <><span className="li-line li-title" /><span className="li-line li-sub" /></>,
    agenda: <><span className="li-dot" /><span className="li-dot" /><span className="li-dot" /></>,
    section: <><span className="li-num">01</span></>,
    bullets: <><span className="li-bar" /><span className="li-bar" /><span className="li-bar" /></>,
    twoColumn: <><span className="li-col" /><span className="li-col" /></>,
    quote: <><span className="li-quote">“</span></>,
    stats: <><span className="li-card" /><span className="li-card" /><span className="li-card" /></>,
    timeline: <><span className="li-tl" /></>,
    closing: <><span className="li-line li-title" /><span className="li-line li-sub" /></>,
  };
  return <span className={`layout-icon li-${layout}`}>{map[layout]}</span>;
}
