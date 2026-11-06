import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  Redo2,
  StickyNote,
  Trash2,
  Undo2,
  Play,
  Settings2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import type { Deck, Project, Slide, SlideLayout, Theme } from '../../shared/types';
import { getTheme, LAYOUT_META } from '../../shared/themes';
import { createBlankSlide, uid } from '../../shared/layouts';
import { assistSlide, downloadPptx, fetchProject, saveProject } from '../api';
import { navigate } from '../lib/router';
import { SlideThumb, SlideView, LayoutIcon } from '../components/SlideView';
import { Inspector } from '../components/Inspector';
import { Presenter } from '../components/Presenter';
import { toast } from '../components/Toaster';

type SaveState = 'saved' | 'dirty' | 'saving' | 'error';
type AssistAction = 'polish' | 'expand' | 'shorten' | 'note';

const LAYOUT_NAME = Object.fromEntries(LAYOUT_META.map((l) => [l.id, l.name])) as Record<SlideLayout, string>;

export function Editor({
  id,
  onOpenSettings,
}: {
  id: string;
  onOpenSettings: () => void;
}) {
  const [project, setProject] = useState<Project | null>(null);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [exporting, setExporting] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [assistBusy, setAssistBusy] = useState<AssistAction | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [historyTick, setHistoryTick] = useState(0);

  const deckRef = useRef<Deck | null>(null);
  const skipSave = useRef(true);
  const history = useRef<{ past: Deck[]; future: Deck[]; lastPush: number }>({
    past: [],
    future: [],
    lastPush: 0,
  });

  const theme: Theme = getTheme(deck?.themeId || 'paper');
  const slides = deck?.slides ?? [];
  const selected = slides.find((s) => s.id === selectedId) || slides[0];
  const selectedIndex = selected ? slides.findIndex((s) => s.id === selected.id) : 0;

  useEffect(() => {
    let alive = true;
    skipSave.current = true;
    fetchProject(id)
      .then((p) => {
        if (!alive) return;
        setProject(p);
        setDeck(p.deck);
        deckRef.current = p.deck;
        setSelectedId(p.deck.slides[0]?.id ?? null);
        setSaveState('saved');
        document.title = `${p.deck.title} · SlideCraft`;
      })
      .catch((e) => {
        if (!alive) return;
        setLoadError((e as Error).message || '加载失败');
      });
    return () => {
      alive = false;
    };
  }, [id]);

  useEffect(() => {
    if (!deck) return;
    document.title = `${deck.title} · SlideCraft`;
  }, [deck?.title]);

  useEffect(() => {
    if (!selected && slides.length) setSelectedId(slides[0].id);
  }, [selected, slides]);

  function ensureSelection(next: Deck): void {
    if (!next.slides.some((s) => s.id === selectedId)) {
      setSelectedId(next.slides[0]?.id ?? null);
    }
  }

  const mutate = useCallback((fn: (d: Deck) => Deck, coalesce = false) => {
    const current = deckRef.current;
    if (!current) return;
    const next = fn(current);
    if (next === current) return;
    const h = history.current;
    const now = Date.now();
    if (!coalesce || now - h.lastPush > 700) {
      h.past.push(current);
      if (h.past.length > 60) h.past.shift();
      h.future = [];
    }
    h.lastPush = now;
    deckRef.current = next;
    setDeck(next);
    setSaveState('dirty');
    setHistoryTick((t) => t + 1);
    ensureSelection(next);
  }, [selectedId]);

  const patchSlide = useCallback(
    (patch: Partial<Slide>, coalesce = true) => {
      if (!selected) return;
      const slideId = selected.id;
      mutate(
        (d) => ({
          ...d,
          slides: d.slides.map((s) => (s.id === slideId ? { ...s, ...patch } : s)),
        }),
        coalesce,
      );
    },
    [selected, mutate],
  );

  const patchDeck = useCallback(
    (patch: Partial<Deck>) => {
      mutate((d) => ({ ...d, ...patch }), true);
    },
    [mutate],
  );

  const changeLayout = useCallback(
    (layout: SlideLayout) => {
      if (!selected) return;
      const blank = createBlankSlide(layout, selectedIndex);
      const patch: Partial<Slide> = { layout };
      if (layout === 'stats' && !selected.metrics?.length) patch.metrics = blank.metrics;
      if (layout === 'timeline' && !selected.milestones?.length) patch.milestones = blank.milestones;
      if (layout === 'quote' && !selected.quoteBy) patch.quoteBy = blank.quoteBy;
      if (['agenda', 'bullets', 'twoColumn', 'closing'].includes(layout) && !selected.bullets.length) {
        patch.bullets = blank.bullets;
      }
      mutate(
        (d) => ({
          ...d,
          slides: d.slides.map((s) => (s.id === selected.id ? { ...s, ...patch } : s)),
        }),
        false,
      );
    },
    [selected, selectedIndex, mutate],
  );

  const addSlide = useCallback(
    (layout: SlideLayout, afterIndex?: number) => {
      if (!deckRef.current) return;
      const blank = createBlankSlide(layout);
      const at = (afterIndex ?? selectedIndex) + 1;
      mutate(
        (d) => {
          const next = [...d.slides];
          next.splice(at, 0, blank);
          return { ...d, slides: next };
        },
        false,
      );
      setSelectedId(blank.id);
      setAddOpen(false);
    },
    [selectedIndex, mutate],
  );

  const duplicateSlide = useCallback(() => {
    if (!selected) return;
    const copy: Slide = JSON.parse(JSON.stringify(selected));
    copy.id = uid('sl');
    mutate(
      (d) => {
        const at = d.slides.findIndex((s) => s.id === selected.id) + 1;
        const next = [...d.slides];
        next.splice(at, 0, copy);
        return { ...d, slides: next };
      },
      false,
    );
    setSelectedId(copy.id);
    toast('已复制这一页', 'info');
  }, [selected, mutate]);

  const deleteSlide = useCallback(() => {
    if (!selected) return;
    if (slides.length <= 1) {
      toast('至少保留一页幻灯片', 'error');
      return;
    }
    const idx = slides.findIndex((s) => s.id === selected.id);
    mutate((d) => ({ ...d, slides: d.slides.filter((s) => s.id !== selected.id) }), false);
    const neighbor = slides[idx + 1] || slides[idx - 1];
    setSelectedId(neighbor?.id ?? null);
  }, [selected, slides, mutate]);

  const moveSlide = useCallback(
    (from: number, to: number) => {
      if (from === to || from < 0 || to < 0) return;
      mutate(
        (d) => {
          const next = [...d.slides];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          return { ...d, slides: next };
        },
        false,
      );
    },
    [mutate],
  );

  const undo = useCallback(() => {
    const h = history.current;
    const prev = h.past.pop();
    if (!prev || !deckRef.current) return;
    h.future.push(deckRef.current);
    deckRef.current = prev;
    setDeck(prev);
    setSaveState('dirty');
    setHistoryTick((t) => t + 1);
    ensureSelection(prev);
  }, [selectedId]);

  const redo = useCallback(() => {
    const h = history.current;
    const next = h.future.pop();
    if (!next || !deckRef.current) return;
    h.past.push(deckRef.current);
    deckRef.current = next;
    setDeck(next);
    setSaveState('dirty');
    setHistoryTick((t) => t + 1);
    ensureSelection(next);
  }, [selectedId]);

  const selectRelative = useCallback(
    (delta: number) => {
      if (!deckRef.current) return;
      const list = deckRef.current.slides;
      const cur = list.findIndex((s) => s.id === selectedId);
      const next = list[Math.min(list.length - 1, Math.max(0, cur + delta))];
      if (next) setSelectedId(next.id);
    },
    [selectedId],
  );

  // autosave
  useEffect(() => {
    if (!deck) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const snapshot = deck;
    setSaveState((s) => (s === 'saving' ? s : 'dirty'));
    const t = window.setTimeout(async () => {
      setSaveState('saving');
      try {
        const updated = await saveProject(id, { deck: snapshot, title: snapshot.title });
        setProject(updated);
        setSaveState('saved');
      } catch (e) {
        setSaveState('error');
        toast(`保存失败：${(e as Error).message}`, 'error');
      }
    }, 900);
    return () => window.clearTimeout(t);
  }, [deck, id]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (saveState === 'dirty' || saveState === 'saving') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const editing =
        el?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName || '');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (editing) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (editing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        selectRelative(1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        selectRelative(-1);
      } else if (e.key === 'Escape') {
        setAddOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, selectRelative]);

  const flush = useCallback(async (): Promise<boolean> => {
    if (!deckRef.current) return false;
    setSaveState('saving');
    try {
      const updated = await saveProject(id, { deck: deckRef.current, title: deckRef.current.title });
      setProject(updated);
      setSaveState('saved');
      return true;
    } catch (e) {
      setSaveState('error');
      toast(`保存失败：${(e as Error).message}`, 'error');
      return false;
    }
  }, [id]);

  useEffect(() => {
    const onSave = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void flush();
      }
    };
    window.addEventListener('keydown', onSave);
    return () => window.removeEventListener('keydown', onSave);
  }, [flush]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const ok = await flush();
      if (ok && deckRef.current) {
        await downloadPptx(id, deckRef.current.title);
        toast('PPTX 已导出，可以用 PowerPoint / Keynote 打开');
      }
    } catch (e) {
      toast((e as Error).message || '导出失败', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleAssist = async (action: AssistAction) => {
    if (!selected || assistBusy) return;
    setAssistBusy(action);
    try {
      const { patch, warning, engine } = await assistSlide(id, selected.id, action);
      patchSlide(patch, false);
      if (warning) toast(warning, 'info');
      else
        toast(
          action === 'note'
            ? '备注已生成'
            : `${engine === 'demo' ? '本地引擎' : '模型'}已改写这一页`,
        );
    } catch (e) {
      toast((e as Error).message || '改写失败', 'error');
    } finally {
      setAssistBusy(null);
    }
  };

  const goHome = async () => {
    await flush();
    navigate('/');
  };

  if (loadError) {
    return (
      <div className="ed-error">
        <AlertCircle size={30} />
        <h2>打不开这套演示</h2>
        <p>{loadError}</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          回到首页
        </button>
      </div>
    );
  }

  if (!deck || !project || !selected) {
    return (
      <div className="ed-loading">
        <span className="ed-loading-mark">
          <i /><i /><i /><i />
        </span>
        <span>正在打开演示…</span>
      </div>
    );
  }

  const saveLabel =
    saveState === 'saved'
      ? '已保存'
      : saveState === 'saving'
        ? '保存中…'
        : saveState === 'error'
          ? '保存失败'
          : '未保存';

  return (
    <div className="editor">
      <header className="ed-head">
        <div className="ed-left">
          <button className="ed-back" onClick={goHome} title="返回首页">
            <ArrowLeft size={17} />
          </button>
          <span className="ed-mark">
            <i /><i /><i /><i />
          </span>
          <div className="ed-title-area">
            <input
              className="ed-title"
              value={deck.title}
              onChange={(e) => patchDeck({ title: e.target.value })}
              spellCheck={false}
              aria-label="演示标题"
            />
            <div className="ed-subline">
              <span>{slides.length} 页</span>
              <span className="ed-dot">·</span>
              <span>{theme.name}</span>
              <span className="ed-dot">·</span>
              <span className={`save-state is-${saveState}`}>
                <i />
                {saveLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="ed-actions">
          <div className="ed-history">
            <button
              className="ed-icon"
              onClick={undo}
              disabled={history.current.past.length === 0}
              title="撤销 (⌘Z)"
            >
              <Undo2 size={15} />
            </button>
            <button
              className="ed-icon"
              onClick={redo}
              disabled={history.current.future.length === 0}
              title="重做 (⇧⌘Z)"
            >
              <Redo2 size={15} />
            </button>
          </div>
          <span className="ed-divider" />
          <button className="ed-ghost" onClick={onOpenSettings}>
            <Settings2 size={15} />
            <span>引擎</span>
          </button>
          <button className="ed-ghost" onClick={() => setPresenting(true)}>
            <Play size={14} />
            <span>放映</span>
          </button>
          <button className="ed-export" onClick={handleExport} disabled={exporting}>
            {exporting ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
            {exporting ? '正在导出' : '导出 PPTX'}
          </button>
        </div>
      </header>

      <div className="ed-main">
        <aside className="ed-rail">
          <div className="rail-head">
            <span>
              幻灯片 <b>{slides.length}</b>
            </span>
            <button className="rail-plus" onClick={() => setAddOpen((v) => !v)} title="新建幻灯片">
              <Plus size={15} />
            </button>
          </div>
          <div className="rail-scroll">
            {slides.map((s, i) => (
              <div
                key={s.id}
                className={`thumb-wrap ${dragIndex === i ? 'is-dragging' : ''}`}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragEnd={() => setDragIndex(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) moveSlide(dragIndex, i);
                  setDragIndex(null);
                }}
              >
                <SlideThumb
                  slide={s}
                  theme={theme}
                  deck={deck}
                  index={i}
                  total={slides.length}
                  selected={s.id === selected.id}
                  onClick={() => setSelectedId(s.id)}
                />
                <span className="thumb-drag" aria-hidden>
                  <i /><i /><i /><i /><i /><i />
                </span>
              </div>
            ))}
            <button className="rail-add" onClick={() => setAddOpen((v) => !v)}>
              <Plus size={14} /> 新建幻灯片
            </button>
          </div>
          <div className="rail-foot">
            <span>拖动缩略图排序</span>
          </div>
        </aside>

        <main className="ed-canvas-area">
          <div className="canvas-topline">
            <span className="layout-pill">
              <LayoutIcon layout={selected.layout} />
              {LAYOUT_NAME[selected.layout]}
            </span>
            <div className="canvas-nav">
              <button
                onClick={() => selectRelative(-1)}
                disabled={selectedIndex <= 0}
                aria-label="上一页"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="mono">
                {String(selectedIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </span>
              <button
                onClick={() => selectRelative(1)}
                disabled={selectedIndex >= slides.length - 1}
                aria-label="下一页"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="canvas-holder">
            <div className="canvas">
              <SlideView
                slide={selected}
                theme={theme}
                deck={deck}
                index={selectedIndex}
                total={slides.length}
                editable
                onChange={(patch) => patchSlide(patch, true)}
                onFocus={() => setSelectedId(selected.id)}
              />
            </div>
          </div>

          <div className={`canvas-notes ${showNotes ? 'is-open' : ''}`}>
            <span className="notes-label">备注</span>
            <p>{selected.note || '这一页还没有备注。点击下方按钮写下讲法。'}</p>
          </div>

          <div className="canvas-bar">
            <button onClick={() => setAddOpen((v) => !v)}>
              <Plus size={14} /> 新建页
            </button>
            <button onClick={duplicateSlide}>
              <Copy size={14} /> 复制
            </button>
            <button onClick={deleteSlide} className="danger">
              <Trash2 size={14} />
            </button>
            <span className="bar-spacer" />
            <button
              className={showNotes ? 'is-on' : ''}
              onClick={() => setShowNotes((v) => !v)}
              title="显示演讲备注"
            >
              <StickyNote size={14} /> 备注
            </button>
          </div>

          {addOpen && (
            <>
              <div className="pop-scrim" onClick={() => setAddOpen(false)} />
              <div className="layout-pop">
                <div className="layout-pop-head">
                  <span>选择版式，新建一页</span>
                  <button className="ed-icon" onClick={() => setAddOpen(false)}>
                    <X size={14} />
                  </button>
                </div>
                <div className="layout-pop-grid">
                  {LAYOUT_META.map((l) => (
                    <button key={l.id} onClick={() => addSlide(l.id)}>
                      <LayoutIcon layout={l.id} />
                      <span>{l.name}</span>
                      <em>{l.hint}</em>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </main>

        <aside className="ed-inspector">
          <Inspector
            deck={deck}
            slide={selected}
            theme={theme}
            assistBusy={assistBusy}
            onPatch={(p) => {
              if (p.layout && Object.keys(p).length === 1) changeLayout(p.layout);
              else patchSlide(p, true);
            }}
            onDeckPatch={patchDeck}
            onThemeChange={(themeId) => mutate((d) => ({ ...d, themeId }), false)}
            onAssist={handleAssist}
          />
        </aside>
      </div>

      {presenting && (
        <Presenter deck={deck} theme={theme} startIndex={selectedIndex} onClose={() => setPresenting(false)} />
      )}
    </div>
  );
}
