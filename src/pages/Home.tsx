import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  FileDown,
  Layers,
  LayoutTemplate,
  Loader2,
  Lock,
  PenLine,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { Brief, Deck, Project, ProjectSummary, Slide, Theme, ToneId } from '../../shared/types';
import { PURPOSES, THEMES, TONES, getTheme } from '../../shared/themes';
import { createBlankSlide, sampleDeck } from '../../shared/layouts';
import { deleteProject, fetchProjects, generateDeck } from '../api';
import { navigate } from '../lib/router';
import { SlideView } from '../components/SlideView';
import { GenerationOverlay, type GenStage, type GenState } from '../components/GenerationOverlay';
import { toast } from '../components/Toaster';

const PRESETS = [
  { label: 'AI 与大学课堂', brief: { topic: 'AI 如何改变大学课堂', audience: '高校教师', purpose: '课程分享', themeId: 'paper', tone: 'sharp' as ToneId } },
  { label: '产品发布 2026', brief: { topic: '让协作更轻：2026 产品发布', audience: '团队与客户', purpose: '产品发布', themeId: 'noir', tone: 'confident' as ToneId } },
  { label: '城市公共空间', brief: { topic: '城市更新中的公共空间', audience: '城市管理者', purpose: '方案提案', themeId: 'forest', tone: 'academic' as ToneId } },
  { label: '新晋管理者第一课', brief: { topic: '第一次带团队，先做对这四件事', audience: '新晋管理者', purpose: '个人分享', themeId: 'clay', tone: 'warm' as ToneId } },
];

const PAGE_OPTIONS = [6, 8, 10, 12, 14];

function timeAgo(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} 天前`;
  return new Date(iso).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

function mergeStage(prev: GenStage[], next: GenStage): GenStage[] {
  const map = new Map(prev.map((s) => [s.key, s]));
  map.set(next.key, next);
  return [...map.values()];
}

export function Home({
  onOpenSettings,
  settingsHasKey,
}: {
  onOpenSettings: () => void;
  settingsHasKey: boolean;
}) {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('');
  const [purpose, setPurpose] = useState<string>('工作汇报');
  const [slideCount, setSlideCount] = useState(10);
  const [tone, setTone] = useState<ToneId>('confident');
  const [themeId, setThemeId] = useState('paper');
  const [sourceText, setSourceText] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [gen, setGen] = useState<GenState | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const topicRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const navTimer = useRef<number | null>(null);

  const activeTheme = getTheme(themeId);

  useEffect(() => {
    fetchProjects()
      .then(setProjects)
      .catch(() => setProjects([]));
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = gen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [gen]);

  useEffect(() => {
    return () => {
      if (navTimer.current) window.clearTimeout(navTimer.current);
      abortRef.current?.abort();
    };
  }, []);

  const stagePreview = useMemo(() => {
    const paper = sampleDeck('paper');
    const noir = sampleDeck('noir');
    const royal = sampleDeck('royal');
    return [
      { theme: getTheme('paper'), slide: paper.slides[0], label: '封面', note: '暖白 · 编辑感', tilt: -2.4 },
      { theme: getTheme('noir'), slide: noir.slides[1], label: '数据', note: '墨黑 · 荧光', tilt: 1.6 },
      { theme: getTheme('royal'), slide: royal.slides[2], label: '金句', note: '靛蓝 · 学院', tilt: -1.2 },
    ];
  }, []);

  const scrollToGenerator = () => {
    document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => topicRef.current?.focus(), 480);
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setTopic(p.brief.topic);
    setAudience(p.brief.audience);
    setPurpose(p.brief.purpose);
    setThemeId(p.brief.themeId);
    setTone(p.brief.tone);
    topicRef.current?.focus();
  };

  const chooseTheme = (id: string) => {
    setThemeId(id);
    scrollToGenerator();
  };

  const runGenerate = async () => {
    if (topic.trim().length < 2) {
      toast('先写下一个想讲的题目', 'error');
      topicRef.current?.focus();
      return;
    }
    const brief: Brief = {
      topic: topic.trim(),
      audience: audience.trim(),
      purpose,
      slideCount,
      tone,
      language: 'zh',
      themeId,
      sourceText: sourceText.trim(),
    };
    const initial: GenState = {
      status: 'running',
      topic: brief.topic,
      stages: [],
      progress: 5,
      slides: [],
    };
    setGen(initial);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      await generateDeck(
        brief,
        {
          onStage: (st) =>
            setGen((g) =>
              g ? { ...g, progress: st.progress, stages: mergeStage(g.stages, st as GenStage) } : g,
            ),
          onSlide: (sl) =>
            setGen((g) => (g ? { ...g, slides: [...g.slides.filter((s) => s.index !== sl.index), sl] } : g)),
          onDone: ({ project, engine, warning }) => {
            setGen((g) =>
              g
                ? {
                    ...g,
                    status: 'done',
                    progress: 100,
                    project,
                    engine,
                    warning,
                    slides: project.deck.slides.map((s, index) => ({
                      index,
                      title: s.title,
                      layout: s.layout,
                      total: project.deck.slides.length,
                    })),
                  }
                : g,
            );
            fetchProjects().then(setProjects).catch(() => undefined);
            navTimer.current = window.setTimeout(() => navigate(`/app/${project.id}`), 1500);
          },
          onError: (message) =>
            setGen((g) => (g ? { ...g, status: 'error', error: message } : g)),
        },
        ctrl.signal,
      );
    } catch (e) {
      if ((e as Error).name === 'AbortError') {
        setGen(null);
        return;
      }
      setGen((g) => (g ? { ...g, status: 'error', error: (e as Error).message } : g));
    } finally {
      abortRef.current = null;
    }
  };

  const cancelGenerate = () => {
    abortRef.current?.abort();
    if (navTimer.current) window.clearTimeout(navTimer.current);
    setGen(null);
    toast('已取消本次生成', 'info');
  };

  const closeOverlay = () => {
    if (navTimer.current) window.clearTimeout(navTimer.current);
    if (gen?.project) navigate(`/app/${gen.project.id}`);
    else setGen(null);
  };

  const openProject = (p: ProjectSummary) => {
    navigate(`/app/${p.id}`);
  };

  const removeProject = async (e: React.MouseEvent, p: ProjectSummary) => {
    e.stopPropagation();
    if (!window.confirm(`删除「${p.title}」？此操作不可撤销。`)) return;
    try {
      await deleteProject(p.id);
      setProjects((list) => (list ? list.filter((x) => x.id !== p.id) : list));
      toast('已删除', 'info');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  };

  return (
    <div className="home">
      <header className={`site-head ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="head-inner">
          <button className="wordmark" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <span className="wordmark-mark">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="wordmark-name">SlideCraft</span>
            <span className="wordmark-cn">幻灯工坊</span>
          </button>
          <nav className="head-nav">
            <a href="#product">怎么工作</a>
            <a href="#themes">主题</a>
            <a href="#projects">我的演示</a>
          </nav>
          <div className="head-actions">
            <button className="btn btn-quiet settings-btn" onClick={onOpenSettings}>
              <Settings2 size={15} />
              <span>生成引擎</span>
              <i className={`engine-dot ${settingsHasKey ? 'is-live' : ''}`} />
            </button>
            <button className="btn btn-primary head-cta" onClick={scrollToGenerator}>
              开始创作
              <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-glow" aria-hidden />
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow">
                <Sparkles size={13} />
                AI 原生演示工作台
                <span className="eyebrow-line" />
              </div>
              <h1>
                把想法，
                <br />
                <em>变成一场好演讲。</em>
              </h1>
              <p className="lede">
                输入一句话，SlideCraft 帮你搭好叙事结构、写好逐页文案、配好视觉版式。
                每一页都能直接改，导出就是能用的 PPTX。
              </p>
              <div className="hero-facts">
                <span><b>9</b> 种版式</span>
                <span><b>8</b> 套主题</span>
                <span><b>原生</b> PPTX</span>
                <span><b>本地</b> 存储</span>
              </div>
              <button className="hero-link" onClick={scrollToGenerator}>
                从一个题目开始
                <ArrowRight size={15} />
              </button>
            </div>

            <div className="hero-gen" id="generator">
              <div className="hero-float" aria-hidden>
                <SlideView
                  slide={sampleDeck('sunset').slides[0]}
                  theme={getTheme('sunset')}
                  deck={sampleDeck('sunset')}
                  index={0}
                  total={3}
                />
              </div>
              <div className="gen-card">
                <div className="gen-card-head">
                  <div>
                    <span className="gen-overline">NEW DECK</span>
                    <h2>做一套演示</h2>
                  </div>
                  <span className="badge">
                    <span className="dot" />
                    {settingsHasKey ? '模型已配置' : '引擎就绪'}
                  </span>
                </div>

                <div className="topic-box">
                  <textarea
                    ref={topicRef}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value.slice(0, 200))}
                    rows={2}
                    placeholder="你想讲什么？例如：AI 如何改变大学课堂"
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') runGenerate();
                    }}
                  />
                  <span className="topic-count mono">{topic.length}/200</span>
                </div>

                <div className="preset-row">
                  {PRESETS.map((p) => (
                    <button key={p.label} className="preset" onClick={() => applyPreset(p)}>
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="gen-grid">
                  <label className="mini-field">
                    <span>受众</span>
                    <input
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      placeholder="例如：高校教师"
                    />
                  </label>
                  <label className="mini-field">
                    <span>场合</span>
                    <span className="select-wrap">
                      <select value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                        {PURPOSES.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                      <ChevronDown size={13} />
                    </span>
                  </label>
                </div>

                <div className="gen-row">
                  <span className="gen-row-label">页数</span>
                  <div className="segment">
                    {PAGE_OPTIONS.map((n) => (
                      <button
                        key={n}
                        className={slideCount === n ? 'is-on' : ''}
                        onClick={() => setSlideCount(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gen-row">
                  <span className="gen-row-label">语气</span>
                  <div className="tone-row">
                    {TONES.map((t) => (
                      <button
                        key={t.id}
                        className={`tone-chip ${tone === t.id ? 'is-on' : ''}`}
                        onClick={() => setTone(t.id)}
                        title={t.hint}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gen-row">
                  <span className="gen-row-label">主题</span>
                  <div className="theme-swatches">
                    {THEMES.map((t) => (
                      <button
                        key={t.id}
                        className={`theme-swatch ${themeId === t.id ? 'is-on' : ''}`}
                        onClick={() => setThemeId(t.id)}
                        title={`${t.name} · ${t.en}`}
                        aria-label={t.name}
                      >
                        <span style={{ background: t.colors.bg }}>
                          <i style={{ background: t.colors.accent }} />
                        </span>
                      </button>
                    ))}
                    <span className="swatch-name">{activeTheme.name}</span>
                  </div>
                </div>

                <button className={`advanced-toggle ${advanced ? 'is-open' : ''}`} onClick={() => setAdvanced((v) => !v)}>
                  <Plus size={14} />
                  粘贴素材或补充要求
                  <ChevronDown size={13} />
                </button>
                {advanced && (
                  <textarea
                    className="source-input"
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    rows={4}
                    placeholder="可选：粘贴文章、会议纪要、产品资料。AI 会优先使用其中的事实与观点。"
                  />
                )}

                <button className="generate-btn" onClick={runGenerate}>
                  <span>生成演示文稿</span>
                  <span className="generate-icon">
                    <ArrowRight size={17} />
                  </span>
                </button>
                <p className="gen-hint">
                  <Lock size={11} /> 内容只保存在本机 · 支持导出可编辑 PPTX
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="stage">
          <div className="stage-head">
            <span className="section-eyebrow">SAME IDEA, THREE TAKES</span>
            <h2>同一句想法，<em>三种讲法。</em></h2>
            <p>版式不是装饰，是让观点被听懂的节奏。</p>
          </div>
          <div className="stage-grid">
            {stagePreview.map((s, i) => (
              <div className="stage-card" key={i} style={{ transform: `rotate(${s.tilt}deg)` }}>
                <div className="stage-frame">
                  <SlideView slide={s.slide} theme={s.theme} deck={sampleDeck(s.theme.id)} index={i} total={3} />
                </div>
                <div className="stage-meta">
                  <strong>{s.label}</strong>
                  <span>{s.note}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="how" id="product">
          <div className="how-inner">
            <div className="how-head">
              <span className="section-eyebrow">HOW IT WORKS</span>
              <h2>先想清楚，<br /><em>再让它好看。</em></h2>
              <p>
                SlideCraft 不是把文字塞进模板。它会先判断这场演示要解决什么问题，
                再决定讲什么、怎么讲、哪一页该停下来。
              </p>
            </div>
            <div className="how-steps">
              {[
                { n: '01', title: '说出你的意图', text: '一个题目、一群听众、一个场合，就够了。', icon: Wand2 },
                { n: '02', title: '得到一条叙事线', text: '开场、推进、转折、收束，自动安排节奏。', icon: Layers },
                { n: '03', title: '逐页改成你的', text: '直接点文字修改，换主题、调版式、加备注。', icon: PenLine },
                { n: '04', title: '导出就能讲', text: '生成原生 16:9 PPTX，字体、颜色、备注都在。', icon: FileDown },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div className="how-step" key={s.n}>
                    <span className="how-num">{s.n}</span>
                    <Icon size={20} strokeWidth={1.6} />
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                );
              })}
            </div>
            <div className="how-bottom">
              <div className="how-quote">
                “演示的本质不是把信息放上去，<br />而是帮听众完成一次理解。”
              </div>
              <div className="how-badges">
                <span><Check size={13} /> 可编辑文本</span>
                <span><Check size={13} /> 演讲备注</span>
                <span><Check size={13} /> 一键换主题</span>
                <span><Check size={13} /> 16:9 原生导出</span>
              </div>
            </div>
          </div>
        </section>

        <section className="themes" id="themes">
          <div className="themes-head">
            <span className="section-eyebrow">CURATED THEMES</span>
            <h2>八套主题，<em>都不像模板。</em></h2>
            <p>同一套内容，换一种气质。点击即刻应用。</p>
          </div>
          <div className="theme-grid">
            {THEMES.map((t) => (
              <ThemeCard key={t.id} theme={t} active={t.id === themeId} onUse={() => chooseTheme(t.id)} />
            ))}
          </div>
        </section>

        <section className="projects" id="projects">
          <div className="projects-head">
            <div>
              <span className="section-eyebrow">YOUR DECKS</span>
              <h2>我的演示</h2>
            </div>
            <button className="btn btn-ghost" onClick={scrollToGenerator}>
              <Plus size={15} /> 新建一套
            </button>
          </div>
          {projects === null ? (
            <div className="project-loading">
              <Loader2 size={18} className="spin" /> 正在读取…
            </div>
          ) : projects.length === 0 ? (
            <button className="project-empty" onClick={scrollToGenerator}>
              <span className="empty-mark">
                <LayoutTemplate size={24} strokeWidth={1.4} />
              </span>
              <span>
                <strong>你的第一套演示，会出现在这里。</strong>
                <em>从上面的题目开始，或者粘贴一份已有资料。</em>
              </span>
              <ArrowUpRight size={18} />
            </button>
          ) : (
            <div className="project-grid">
              {projects.map((p) => (
                <ProjectCard key={p.id} project={p} onOpen={() => openProject(p)} onDelete={(e) => removeProject(e, p)} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="site-foot">
        <div className="foot-inner">
          <div className="foot-brand">
            <span className="wordmark-mark small">
              <i /><i /><i /><i />
            </span>
            <div>
              <strong>SlideCraft · 幻灯工坊</strong>
              <span>把想法，变成一场好演讲。</span>
            </div>
          </div>
          <div className="foot-meta">
            <span>本地全栈应用 · 数据存储于本机</span>
            <button className="foot-settings" onClick={onOpenSettings}>
              <Settings2 size={13} /> 生成引擎
            </button>
          </div>
        </div>
      </footer>

      <GenerationOverlay state={gen} onOpen={(id) => navigate(`/app/${id}`)} onClose={closeOverlay} onCancel={cancelGenerate} />
    </div>
  );
}

const THEME_PREVIEW_LAYOUTS = [
  'cover',
  'stats',
  'bullets',
  'twoColumn',
  'quote',
  'timeline',
  'cover',
  'stats',
] as const;

function ThemeCard({ theme, active, onUse }: { theme: Theme; active: boolean; onUse: () => void }) {
  const deck = useMemo(() => {
    const i = THEMES.findIndex((t) => t.id === theme.id);
    const layout = THEME_PREVIEW_LAYOUTS[i % THEME_PREVIEW_LAYOUTS.length];
    const slide = createBlankSlide(layout, i);
    if (layout === 'cover') {
      slide.title = '把复杂的事，\n讲清楚';
      slide.subtitle = '从一句想法，到一套完整的叙事。';
      slide.kicker = 'SLIDECRAFT · AI DECK';
    }
    return { title: theme.name, themeId: theme.id, slides: [slide] };
  }, [theme.id]);
  return (
    <button className={`theme-card ${active ? 'is-active' : ''}`} onClick={onUse}>
      <div className="theme-preview">
        <SlideView slide={deck.slides[0]} theme={theme} deck={deck} index={0} total={3} />
        <span className="theme-preview-tag">{theme.en}</span>
        {active && <span className="theme-active"><Check size={12} /> 当前</span>}
      </div>
      <div className="theme-info">
        <strong>{theme.name}</strong>
        <span>{theme.mood}</span>
      </div>
    </button>
  );
}

function ProjectCard({
  project,
  onOpen,
  onDelete,
}: {
  project: ProjectSummary;
  onOpen: () => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const theme = getTheme(project.themeId);
  const slide: Slide = {
    id: 'cover',
    layout: 'cover',
    title: project.cover?.title || project.title,
    subtitle: project.cover?.subtitle || project.topic,
    kicker: project.cover?.kicker || 'SLIDECRAFT',
    bullets: [],
  };
  const deck: Deck = { title: project.title, themeId: project.themeId, slides: [slide] };
  return (
    <div className="project-card" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen()}>
      <div className="project-cover">
        <SlideView slide={slide} theme={theme} deck={deck} index={0} total={project.slideCount || 1} />
        <button className="project-delete" onClick={onDelete} aria-label="删除演示">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="project-meta">
        <div>
          <strong>{project.title}</strong>
          <span>{project.slideCount} 页 · {theme.name} · {timeAgo(project.updatedAt)}</span>
        </div>
        <ArrowUpRight size={16} className="project-arrow" />
      </div>
    </div>
  );
}
