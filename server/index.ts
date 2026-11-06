import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Brief, Deck, Project, Slide, ToneId } from '../shared/types';
import { getTheme, THEMES, LAYOUT_IDS } from '../shared/themes';
import { normalizeDeck } from '../shared/layouts';
import { buildFallbackDeck, localAssist } from './fallback';
import {
  assistWithProvider,
  generateWithProvider,
  resolveProvider,
  testProvider,
} from './ai';
import {
  deleteProject,
  duplicateProject,
  getProject,
  getPublicSettings,
  initStore,
  insertProject,
  listProjects,
  saveSettings,
  updateProject,
} from './store';
import { buildPptx } from './pptx';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const PORT = Number(process.env.PORT || 8787);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function newId(prefix = 'p'): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

function validateBrief(input: unknown): { brief?: Brief; error?: string } {
  const b = (input ?? {}) as Record<string, unknown>;
  const topic = typeof b.topic === 'string' ? b.topic.trim() : '';
  if (topic.length < 2) return { error: '请至少输入一个主题（2 个字以上）' };
  if (topic.length > 300) return { error: '主题太长了，请控制在 300 字以内' };
  const themeId = typeof b.themeId === 'string' && THEMES.some((t) => t.id === b.themeId) ? b.themeId : 'paper';
  const tone = (['confident', 'warm', 'sharp', 'academic', 'inspiring'] as ToneId[]).includes(b.tone as ToneId)
    ? (b.tone as ToneId)
    : 'confident';
  const slideCount = Math.min(16, Math.max(6, Number(b.slideCount) || 10));
  const language = b.language === 'en' ? 'en' : 'zh';
  return {
    brief: {
      topic,
      audience: typeof b.audience === 'string' ? b.audience.trim().slice(0, 120) : '',
      purpose: typeof b.purpose === 'string' ? b.purpose.trim().slice(0, 60) : '工作汇报',
      slideCount,
      tone,
      language,
      themeId,
      sourceText: typeof b.sourceText === 'string' ? b.sourceText.slice(0, 12000) : '',
      extra: typeof b.extra === 'string' ? b.extra.slice(0, 500) : '',
    },
  };
}

function sanitizeDeck(input: unknown, themeId: string): Deck | null {
  if (!input || typeof input !== 'object') return null;
  const deck = normalizeDeck(input, themeId);
  if (deck.slides.length > 20) deck.slides = deck.slides.slice(0, 20);
  deck.slides = deck.slides.map((s) => ({
    ...s,
    layout: LAYOUT_IDS.includes(s.layout as any) ? s.layout : 'bullets',
  }));
  return deck;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    name: 'slidecraft-api',
    projects: listProjects().length,
    provider: getPublicSettings().provider,
    themes: THEMES.length,
  });
});

app.get('/api/projects', (_req, res) => {
  res.json({ projects: listProjects() });
});

app.get('/api/projects/:id', (req, res) => {
  const project = getProject(req.params.id);
  if (!project) return res.status(404).json({ error: '项目不存在' });
  res.json({ project });
});

app.post('/api/projects', async (req, res) => {
  const { brief, error } = validateBrief(req.body);
  if (error || !brief) return res.status(400).json({ error });
  const deck = buildFallbackDeck(brief);
  const now = new Date().toISOString();
  const project: Project = {
    id: newId(),
    title: deck.title,
    brief,
    deck,
    createdAt: now,
    updatedAt: now,
    status: 'draft',
    engine: 'demo',
  };
  await insertProject(project);
  res.status(201).json({ project });
});

app.put('/api/projects/:id', async (req, res) => {
  const project = getProject(req.params.id);
  if (!project) return res.status(404).json({ error: '项目不存在' });
  const body = (req.body ?? {}) as Record<string, unknown>;
  const patch: Partial<Project> = {};
  if (body.deck) {
    const deck = sanitizeDeck(body.deck, project.deck.themeId);
    if (!deck) return res.status(400).json({ error: '演示文稿数据无效' });
    patch.deck = deck;
    patch.status = 'ready';
  }
  if (typeof body.title === 'string' && body.title.trim()) patch.title = body.title.trim().slice(0, 120);
  if (body.brief && typeof body.brief === 'object') patch.brief = body.brief as Brief;
  const updated = await updateProject(req.params.id, patch);
  res.json({ project: updated });
});

app.delete('/api/projects/:id', async (req, res) => {
  const ok = await deleteProject(req.params.id);
  if (!ok) return res.status(404).json({ error: '项目不存在' });
  res.json({ ok: true });
});

app.post('/api/projects/:id/duplicate', async (req, res) => {
  const copy = await duplicateProject(req.params.id);
  if (!copy) return res.status(404).json({ error: '项目不存在' });
  res.status(201).json({ project: copy });
});

app.get('/api/projects/:id/export.pptx', async (req, res) => {
  const project = getProject(req.params.id);
  if (!project) return res.status(404).json({ error: '项目不存在' });
  try {
    const theme = getTheme(project.deck.themeId);
    const buffer = await buildPptx(project.deck, theme);
    const safeName = (project.title || 'presentation').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80);
    res.setHeader('content-type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader(
      'content-disposition',
      `attachment; filename="slidecraft.pptx"; filename*=UTF-8''${encodeURIComponent(`${safeName}.pptx`)}`,
    );
    res.setHeader('content-length', String(buffer.length));
    res.send(buffer);
  } catch (e) {
    console.error('[export]', e);
    res.status(500).json({ error: `导出失败：${(e as Error).message}` });
  }
});

app.get('/api/settings', (_req, res) => {
  res.json({ settings: getPublicSettings() });
});

app.put('/api/settings', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const provider = ['demo', 'openai', 'ollama'].includes(String(body.provider))
    ? (body.provider as 'demo' | 'openai' | 'ollama')
    : undefined;
  const patch: Record<string, string | null> = {};
  if (provider) patch.provider = provider;
  if (typeof body.baseUrl === 'string') patch.baseUrl = body.baseUrl.trim().slice(0, 300);
  if (typeof body.model === 'string') patch.model = body.model.trim().slice(0, 120);
  if (typeof body.apiKey === 'string' && body.apiKey.trim()) patch.apiKey = body.apiKey.trim().slice(0, 300);
  const settings = await saveSettings(patch as any);
  res.json({ settings });
});

app.delete('/api/settings/key', async (_req, res) => {
  const settings = await saveSettings({ apiKey: '' });
  res.json({ settings });
});

app.post('/api/settings/test', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const current = getPublicSettings();
  const provider = resolveProvider({
    provider: (body.provider as any) || current.provider,
    baseUrl: typeof body.baseUrl === 'string' && body.baseUrl.trim() ? body.baseUrl.trim() : undefined,
    model: typeof body.model === 'string' && body.model.trim() ? body.model.trim() : undefined,
    apiKey: typeof body.apiKey === 'string' && body.apiKey.trim() ? body.apiKey.trim() : undefined,
  });
  const result = await testProvider(provider);
  res.json({ ...result, provider: provider.provider, model: provider.model });
});

app.post('/api/projects/:id/assist', async (req, res) => {
  const project = getProject(req.params.id);
  if (!project) return res.status(404).json({ error: '项目不存在' });
  const body = (req.body ?? {}) as Record<string, unknown>;
  const slideId = String(body.slideId || '');
  const action = String(body.action || 'polish') as 'polish' | 'expand' | 'shorten' | 'note';
  if (!['polish', 'expand', 'shorten', 'note'].includes(action)) {
    return res.status(400).json({ error: '未知的操作' });
  }
  const slide = project.deck.slides.find((s) => s.id === slideId);
  if (!slide) return res.status(404).json({ error: '幻灯片不存在' });
  const provider = resolveProvider();
  let patch: Partial<Slide> | null = null;
  let engine = 'demo';
  let warning: string | undefined;
  if (provider.provider !== 'demo') {
    try {
      patch = await assistWithProvider(slide, action, provider);
      engine = provider.provider;
    } catch (e) {
      warning = `模型不可用，已使用本地改写：${(e as Error).message}`;
    }
  }
  if (!patch) {
    patch = localAssist(slide, action);
    engine = 'demo';
  }
  res.json({ patch, engine, warning });
});

app.post('/api/generate', async (req, res) => {
  const { brief, error } = validateBrief(req.body);
  if (error || !brief) return res.status(400).json({ error });

  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
  });
  res.flushHeaders?.();

  let closed = false;
  res.on('close', () => {
    if (!res.writableEnded) closed = true;
  });
  const send = (event: string, data: unknown) => {
    if (closed) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  const stage = (key: string, label: string, detail: string, progress: number) =>
    send('stage', { key, label, detail, progress });

  try {
    stage('understand', '理解主题', '拆解受众、场合与真正想传达的主张', 12);
    await sleep(320);
    stage('narrative', '构建叙事', '安排开场、推进与收束的节奏', 36);
    await sleep(280);
    stage('copy', '撰写内容', '为每一页写出标题、要点与演讲备注', 62);

    const provider = resolveProvider();
    let deck: Deck;
    let engine: 'demo' | 'openai' | 'ollama' = 'demo';
    let warning: string | undefined;

    if (provider.provider === 'demo') {
      deck = buildFallbackDeck(brief);
      await sleep(550);
    } else {
      try {
        const result = await generateWithProvider(brief, provider);
        deck = { ...result.deck, themeId: brief.themeId };
        engine = result.engine;
      } catch (e) {
        warning = `模型调用失败，已使用内置引擎生成：${(e as Error).message}`;
        deck = buildFallbackDeck(brief);
      }
    }

    stage('design', '设计版式', '匹配主题、留白与视觉层级', 88);
    await sleep(340);

    if (closed) {
      res.end();
      return;
    }

    const now = new Date().toISOString();
    const project: Project = {
      id: newId(),
      title: deck.title || brief.topic,
      brief,
      deck,
      createdAt: now,
      updatedAt: now,
      status: 'ready',
      engine,
    };
    await insertProject(project);

    for (let i = 0; i < deck.slides.length; i++) {
      const s = deck.slides[i];
      send('slide', { index: i, title: s.title, layout: s.layout, total: deck.slides.length });
      await sleep(55);
    }
    send('done', { project, engine, warning });
    res.end();
  } catch (e) {
    console.error('[generate]', e);
    send('error', { message: `生成失败：${(e as Error).message}` });
    res.end();
  }
});

// --- static production build ---
const dist = path.join(ROOT, 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h', index: false }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

app.use('/api', (_req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[server]', err);
  if (res.headersSent) return;
  res.status(500).json({ error: err.message || '服务器内部错误' });
});

start();

async function start() {
  await initStore();
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`[slidecraft] API ready on http://127.0.0.1:${PORT}`);
    console.log(`[slidecraft] provider: ${getPublicSettings().provider}`);
  });
}
