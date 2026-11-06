import { useEffect, useState } from 'react';
import { ArrowRight, Check, Loader2, Sparkles, X, AlertTriangle } from 'lucide-react';
import type { Project } from '../../shared/types';
import { LAYOUT_META } from '../../shared/themes';

export interface GenStage {
  key: string;
  label: string;
  detail: string;
  progress: number;
}

export interface GenState {
  status: 'running' | 'done' | 'error';
  topic: string;
  stages: GenStage[];
  progress: number;
  slides: { index: number; title: string; layout: string; total: number }[];
  project?: Project;
  engine?: string;
  warning?: string;
  error?: string;
}

const STAGES = [
  { key: 'understand', label: '理解主题', detail: '拆解受众、场合与真正想传达的主张' },
  { key: 'narrative', label: '构建叙事', detail: '安排开场、推进与收束的节奏' },
  { key: 'copy', label: '撰写内容', detail: '为每一页写出标题、要点与演讲备注' },
  { key: 'design', label: '设计版式', detail: '匹配主题、留白与视觉层级' },
];

const LAYOUT_NAMES: Record<string, string> = Object.fromEntries(LAYOUT_META.map((l) => [l.id, l.name]));

export function GenerationOverlay({
  state,
  onOpen,
  onClose,
  onCancel,
}: {
  state: GenState | null;
  onOpen: (id: string) => void;
  onClose: () => void;
  onCancel: () => void;
}) {
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (!state || state.status !== 'running') return;
    const timer = window.setInterval(() => setPulse((p) => (p + 1) % 3), 1300);
    return () => window.clearInterval(timer);
  }, [state?.status]);

  if (!state) return null;

  const currentStage = state.stages[state.stages.length - 1]?.key || 'understand';
  const currentIndex = Math.max(0, STAGES.findIndex((s) => s.key === currentStage));
  const progress = state.status === 'done' ? 100 : Math.max(6, state.progress);
  const layoutName = (id: string) => LAYOUT_NAMES[id] || '内容';

  return (
    <div className={`gen-overlay ${state.status}`} role="dialog" aria-modal="true" aria-label="正在生成演示">
      <div className="gen-bg" aria-hidden>
        <div className="gen-bg-grid" />
        <div className="gen-bg-orb" />
      </div>
      <header className="gen-top">
        <span className="gen-logo">
          <i />
          SLIDECRAFT
        </span>
        {state.status === 'running' ? (
          <div className="gen-top-right">
            <span className="gen-live">
              <i className={`pulse-${pulse}`} />
              生成中
            </span>
            <button className="gen-close" onClick={onCancel} aria-label="取消生成">
              <X size={16} />
            </button>
          </div>
        ) : (
          <button className="gen-close" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        )}
      </header>

      <div className="gen-body">
        <aside className="gen-left">
          <div className="gen-eyebrow">
            <Sparkles size={14} />
            {state.status === 'done' ? 'THE DECK IS READY' : state.status === 'error' ? 'SOMETHING WENT WRONG' : 'BUILDING YOUR STORY'}
          </div>
          <h2 className="gen-headline">
            {state.status === 'done' ? (
              <>一套完整的演示，<br /><em>已经准备好了。</em></>
            ) : state.status === 'error' ? (
              <>这一页，<br /><em>还没写出来。</em></>
            ) : (
              <>先想清楚，<br /><em>再让它好看。</em></>
            )}
          </h2>
          <p className="gen-topic">
            <span>主题</span>
            {state.topic}
          </p>

          <div className="gen-progress">
            <div className="gen-progress-track">
              <div className="gen-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div className="gen-progress-meta">
              <span className="mono">{String(Math.round(progress)).padStart(2, '0')}%</span>
              <span>{state.status === 'done' ? '完成' : state.status === 'error' ? '已中止' : '约 20–60 秒'}</span>
            </div>
          </div>

          {state.status === 'done' && state.project && (
            <div className="gen-done-actions">
              <button className="gen-open" onClick={() => onOpen(state.project!.id)}>
                进入编辑器
                <ArrowRight size={16} />
              </button>
              <span className="gen-auto">即将自动打开…</span>
            </div>
          )}

          {state.status === 'error' && (
            <div className="gen-error">
              <AlertTriangle size={16} />
              <div>
                <strong>没有生成成功</strong>
                <p>{state.error || '请稍后重试，或换一个主题描述。'}</p>
              </div>
            </div>
          )}

          {state.status === 'error' && (
            <button className="gen-open" onClick={onClose}>
              返回修改
              <ArrowRight size={16} />
            </button>
          )}

          {state.warning && (
            <p className="gen-warning">
              <AlertTriangle size={13} />
              {state.warning}
            </p>
          )}

          <div className="gen-stages">
            {STAGES.map((s, i) => {
              const done = state.status === 'done' || i < currentIndex;
              const active = state.status === 'running' && i === currentIndex;
              const reached = done || active || (state.status === 'error' && i < currentIndex);
              return (
                <div className={`gen-stage ${done ? 'is-done' : active ? 'is-active' : ''}`} key={s.key}>
                  <span className="gen-stage-mark">
                    {done ? <Check size={12} /> : active ? <Loader2 size={12} className="spin" /> : <i />}
                  </span>
                  <span className="gen-stage-copy">
                    <strong>{s.label}</strong>
                    <span>{s.detail}</span>
                  </span>
                  {active && <span className="gen-stage-wave"><i /><i /><i /></span>}
                  {!reached && i > 0 && <span className="gen-stage-wait">待处理</span>}
                </div>
              );
            })}
          </div>
        </aside>

        <section className="gen-right">
          <div className="gen-right-head">
            <span>{state.status === 'done' ? '演示已生成' : state.status === 'error' ? '生成中断' : '正在成形'}</span>
            <span className="mono">{state.slides.length} 页</span>
          </div>
          <div className="gen-slides">
            {state.slides.length === 0 && state.status === 'running' && (
              <div className="gen-skeletons">
                {[0, 1, 2, 3].map((i) => (
                  <div className="gen-skeleton" key={i} style={{ animationDelay: `${i * 0.12}s` }}>
                    <span />
                    <b />
                  </div>
                ))}
              </div>
            )}
            {state.slides.map((s) => (
              <div className="gen-slide-row" key={s.index}>
                <span className="gen-slide-num">{String(s.index + 1).padStart(2, '0')}</span>
                <span className="gen-slide-main">
                  <strong>{s.title}</strong>
                  <span>{layoutName(s.layout)}</span>
                </span>
                <Check size={14} className="gen-slide-check" />
              </div>
            ))}
            {state.status === 'done' && (
              <div className="gen-slide-row is-last">
                <span className="gen-slide-num">✓</span>
                <span className="gen-slide-main">
                  <strong>{state.project?.title}</strong>
                  <span>{state.slides.length} 页 · 可编辑 · 可导出</span>
                </span>
              </div>
            )}
          </div>
          {state.status === 'running' && (
            <p className="gen-footnote">
              文案与版式会一起生成。生成完成后，每一页都可以直接修改。
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
