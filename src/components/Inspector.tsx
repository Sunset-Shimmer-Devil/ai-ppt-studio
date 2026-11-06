import { useState } from 'react';
import { Check, GripVertical, Plus, Sparkles, Trash2, Wand2, StickyNote, LayoutGrid, Palette } from 'lucide-react';
import type { Deck, Metric, Milestone, Slide, Theme } from '../../shared/types';
import { LAYOUT_META, THEMES } from '../../shared/themes';
import { LayoutIcon } from './SlideView';

type AssistAction = 'polish' | 'expand' | 'shorten' | 'note';

interface Props {
  deck: Deck;
  slide: Slide;
  theme: Theme;
  assistBusy: AssistAction | null;
  onPatch: (patch: Partial<Slide>) => void;
  onDeckPatch: (patch: Partial<Deck>) => void;
  onThemeChange: (id: string) => void;
  onAssist: (action: AssistAction) => void;
}

export function Inspector({
  deck,
  slide,
  theme,
  assistBusy,
  onPatch,
  onDeckPatch,
  onThemeChange,
  onAssist,
}: Props) {
  const [tab, setTab] = useState<'content' | 'design' | 'notes'>('content');
  const [newBullet, setNewBullet] = useState('');

  const bullets = slide.bullets ?? [];
  const setBullet = (i: number, v: string) => {
    const next = [...bullets];
    next[i] = v;
    onPatch({ bullets: next });
  };
  const addBullet = () => {
    if (newBullet.trim()) {
      onPatch({ bullets: [...bullets, newBullet.trim()].slice(0, 6) });
      setNewBullet('');
    } else {
      onPatch({ bullets: [...bullets, '新的要点'].slice(0, 6) });
    }
  };
  const removeBullet = (i: number) => onPatch({ bullets: bullets.filter((_, j) => j !== i) });

  const metrics: Metric[] = slide.metrics ?? [];
  const setMetric = (i: number, key: keyof Metric, v: string) => {
    onPatch({ metrics: metrics.map((m, j) => (j === i ? { ...m, [key]: v } : m)) });
  };
  const addMetric = () => {
    if (metrics.length >= 3) return;
    onPatch({ metrics: [...metrics, { value: '0', label: '新指标', note: '' }] });
  };

  const milestones: Milestone[] = slide.milestones ?? [];
  const setMilestone = (i: number, key: keyof Milestone, v: string) => {
    onPatch({ milestones: milestones.map((m, j) => (j === i ? { ...m, [key]: v } : m)) });
  };
  const addMilestone = () => {
    if (milestones.length >= 4) return;
    onPatch({ milestones: [...milestones, { when: `第 ${milestones.length + 1} 阶段`, title: '新阶段', text: '完成标准' }] });
  };

  const usesBullets = ['agenda', 'bullets', 'twoColumn', 'closing'].includes(slide.layout);
  const hasSubtitle = ['cover', 'section', 'twoColumn', 'closing'].includes(slide.layout);

  return (
    <div className="inspector">
      <div className="ins-tabs">
        <button className={tab === 'content' ? 'is-on' : ''} onClick={() => setTab('content')}>
          <LayoutGrid size={13} /> 内容
        </button>
        <button className={tab === 'design' ? 'is-on' : ''} onClick={() => setTab('design')}>
          <Palette size={13} /> 设计
        </button>
        <button className={tab === 'notes' ? 'is-on' : ''} onClick={() => setTab('notes')}>
          <StickyNote size={13} /> 备注
        </button>
      </div>

      {tab === 'content' && (
        <div className="ins-body">
          <section className="ins-section">
            <div className="ins-label">版式</div>
            <div className="layout-grid">
              {LAYOUT_META.map((l) => (
                <button
                  key={l.id}
                  className={`layout-btn ${slide.layout === l.id ? 'is-on' : ''}`}
                  onClick={() => onPatch({ layout: l.id })}
                  title={l.hint}
                >
                  <LayoutIcon layout={l.id} />
                  <span>{l.name}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="ins-section">
            <div className="ins-label">文案</div>
            <label className="ins-field">
              <span>标题</span>
              <textarea
                className="ins-input ins-title-input"
                value={slide.title}
                rows={2}
                onChange={(e) => onPatch({ title: e.target.value })}
                placeholder="一句有判断力的话"
              />
            </label>
            {hasSubtitle && (
              <label className="ins-field">
                <span>{slide.layout === 'twoColumn' ? '核心结论（右侧卡片）' : '副标题'}</span>
                <textarea
                  className="ins-input"
                  value={slide.subtitle || ''}
                  rows={2}
                  onChange={(e) => onPatch({ subtitle: e.target.value })}
                  placeholder="补一句话，把标题说透"
                />
              </label>
            )}
            <label className="ins-field">
              <span>眉标 / Kicker</span>
              <input
                className="ins-input"
                value={slide.kicker || ''}
                onChange={(e) => onPatch({ kicker: e.target.value })}
                placeholder="例如：01 / 背景"
              />
            </label>
          </section>

          {usesBullets && (
            <section className="ins-section">
              <div className="ins-label">
                {slide.layout === 'closing' ? '联系方式 / CTA' : '要点'}
                <span className="ins-count">{bullets.length}</span>
              </div>
              <div className="bullet-editor">
                {bullets.map((b, i) => (
                  <div className="bullet-row" key={i}>
                    <span className="bullet-handle">
                      <GripVertical size={12} />
                    </span>
                    <textarea
                      value={b}
                      rows={2}
                      onChange={(e) => setBullet(i, e.target.value)}
                      className="ins-input"
                    />
                    <button className="row-del" onClick={() => removeBullet(i)} aria-label="删除">
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
              {bulletEditorAction(slide, bullets, addBullet, newBullet, setNewBullet)}
            </section>
          )}

          {slide.layout === 'stats' && (
            <section className="ins-section">
              <div className="ins-label">
                指标 <span className="ins-count">{metrics.length}/3</span>
              </div>
              {metrics.map((m, i) => (
                <div className="metric-editor" key={i}>
                  <div className="metric-head">
                    <span>指标 0{i + 1}</span>
                    {metrics.length > 1 && (
                      <button
                        className="row-del"
                        onClick={() => onPatch({ metrics: metrics.filter((_, j) => j !== i) })}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                  <div className="metric-grid">
                    <input
                      className="ins-input"
                      value={m.value}
                      onChange={(e) => setMetric(i, 'value', e.target.value)}
                      placeholder="3"
                    />
                    <input
                      className="ins-input"
                      value={m.label}
                      onChange={(e) => setMetric(i, 'label', e.target.value)}
                      placeholder="个关键变化"
                    />
                  </div>
                  <input
                    className="ins-input"
                    value={m.note || ''}
                    onChange={(e) => setMetric(i, 'note', e.target.value)}
                    placeholder="口径说明（可选）"
                  />
                </div>
              ))}
              {metrics.length < 3 && (
                <button className="add-row" onClick={addMetric}>
                  <Plus size={12} /> 添加指标
                </button>
              )}
            </section>
          )}

          {slide.layout === 'timeline' && (
            <section className="ins-section">
              <div className="ins-label">
                阶段 <span className="ins-count">{milestones.length}/4</span>
              </div>
              {milestones.map((m, i) => (
                <div className="metric-editor" key={i}>
                  <div className="metric-head">
                    <span>阶段 0{i + 1}</span>
                    {milestones.length > 2 && (
                      <button
                        className="row-del"
                        onClick={() => onPatch({ milestones: milestones.filter((_, j) => j !== i) })}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                  <div className="metric-grid">
                    <input
                      className="ins-input"
                      value={m.when}
                      onChange={(e) => setMilestone(i, 'when', e.target.value)}
                      placeholder="第 1–2 周"
                    />
                    <input
                      className="ins-input"
                      value={m.title}
                      onChange={(e) => setMilestone(i, 'title', e.target.value)}
                      placeholder="对齐目标"
                    />
                  </div>
                  <input
                    className="ins-input"
                    value={m.text || ''}
                    onChange={(e) => setMilestone(i, 'text', e.target.value)}
                    placeholder="完成标准"
                  />
                </div>
              ))}
              {milestones.length < 4 && (
                <button className="add-row" onClick={addMilestone}>
                  <Plus size={12} /> 添加阶段
                </button>
              )}
            </section>
          )}

          {slide.layout === 'quote' && (
            <section className="ins-section">
              <label className="ins-field">
                <span>出处 / 立场</span>
                <input
                  className="ins-input"
                  value={slide.quoteBy || ''}
                  onChange={(e) => onPatch({ quoteBy: e.target.value })}
                  placeholder="— 本次分享的核心主张"
                />
              </label>
            </section>
          )}

          <section className="ins-section">
            <div className="ins-label">
              <span className="ins-ai-title"><Sparkles size={12} /> AI 改写</span>
            </div>
            <div className="ai-actions">
              {(
                [
                  { id: 'polish', label: '润色', hint: '更具体、更有判断力' },
                  { id: 'expand', label: '扩写', hint: '补足论据与细节' },
                  { id: 'shorten', label: '精简', hint: '压到一句话' },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  className="ai-btn"
                  title={a.hint}
                  onClick={() => onAssist(a.id as AssistAction)}
                  disabled={Boolean(assistBusy)}
                >
                  {assistBusy === a.id ? <span className="mini-spin" /> : <Wand2 size={12} />}
                  {a.label}
                </button>
              ))}
            </div>
            <p className="ins-hint">本地引擎会直接改写；接入模型后由模型完成。</p>
          </section>
        </div>
      )}

      {tab === 'design' && (
        <div className="ins-body">
          <section className="ins-section">
            <div className="ins-label">主题</div>
            <div className="theme-picker">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  className={`theme-opt ${deck.themeId === t.id ? 'is-on' : ''}`}
                  onClick={() => onThemeChange(t.id)}
                >
                  <span className="theme-opt-dot" style={{ background: t.colors.bg }}>
                    <i style={{ background: t.colors.accent }} />
                  </span>
                  <span className="theme-opt-copy">
                    <strong>{t.name}</strong>
                    <em>{t.en}</em>
                  </span>
                  {deck.themeId === t.id && <Check size={13} />}
                </button>
              ))}
            </div>
          </section>

          <section className="ins-section">
            <div className="ins-label">演示信息</div>
            <label className="ins-field">
              <span>演示标题</span>
              <input
                className="ins-input"
                value={deck.title}
                onChange={(e) => onDeckPatch({ title: e.target.value })}
              />
            </label>
            <label className="ins-field">
              <span>副标题</span>
              <input
                className="ins-input"
                value={deck.subtitle || ''}
                onChange={(e) => onDeckPatch({ subtitle: e.target.value })}
                placeholder="用于封面与导出信息"
              />
            </label>
          </section>

          <section className="ins-section">
            <div className="ins-label">画布</div>
            <div className="spec-list">
              <div><span>比例</span><b>16 : 9</b></div>
              <div><span>设计尺寸</span><b>1280 × 720</b></div>
              <div><span>导出格式</span><b>PPTX</b></div>
              <div><span>当前主题</span><b>{theme.name} · {theme.en}</b></div>
            </div>
          </section>
        </div>
      )}

      {tab === 'notes' && (
        <div className="ins-body">
          <section className="ins-section">
            <div className="ins-label">
              演讲备注 <span className="ins-count">{slide.note?.length || 0}</span>
            </div>
            <textarea
              className="ins-input notes-input"
              value={slide.note || ''}
              rows={9}
              onChange={(e) => onPatch({ note: e.target.value })}
              placeholder="这一页要强调什么？怎么过渡到下一页？只有你能看到。"
            />
            <button className="ai-generate-note" onClick={() => onAssist('note')} disabled={Boolean(assistBusy)}>
              {assistBusy === 'note' ? <span className="mini-spin" /> : <Sparkles size={13} />}
              根据这一页生成备注
            </button>
          </section>
          <section className="ins-section">
            <div className="ins-label">讲者提示</div>
            <ul className="notes-tips">
              <li>一页只讲一个判断，先给结论再解释。</li>
              <li>不要照读页面，备注写的是「怎么讲」。</li>
              <li>每页控制在 45–60 秒，10 页约 8–10 分钟。</li>
              <li>章节页停两秒，让听众换气。</li>
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

function bulletEditorAction(
  slide: Slide,
  bullets: string[],
  addBullet: () => void,
  newBullet: string,
  setNewBullet: (v: string) => void,
) {
  if (slide.layout === 'closing') return null;
  return (
    <div className="add-bullet">
      {bullets.length < 6 && (
        <>
          <input
            className="ins-input"
            value={newBullet}
            onChange={(e) => setNewBullet(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addBullet()}
            placeholder="添加一条要点，回车确认"
          />
          <button className="add-bullet-btn" onClick={addBullet} aria-label="添加">
            <Plus size={13} />
          </button>
        </>
      )}
    </div>
  );
}
