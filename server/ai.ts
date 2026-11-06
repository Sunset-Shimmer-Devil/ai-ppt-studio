import type { Brief, ProviderId, Slide } from '../shared/types';
import { normalizeDeck } from '../shared/layouts';
import { getApiKey, getSettings } from './store';

export interface ResolvedProvider {
  provider: ProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export function resolveProvider(override?: Partial<ResolvedProvider>): ResolvedProvider {
  const s = getSettings();
  const provider = (override?.provider ?? s.provider ?? 'demo') as ProviderId;
  if (provider === 'ollama') {
    return {
      provider,
      baseUrl: (override?.baseUrl || s.baseUrl || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/+$/, ''),
      model: override?.model || s.model || 'deepseek-r1:7b',
      apiKey: '',
    };
  }
  return {
    provider,
    baseUrl: (
      override?.baseUrl ||
      process.env.AI_BASE_URL ||
      s.baseUrl ||
      'https://api.openai.com/v1'
    ).replace(/\/+$/, ''),
    model: override?.model || process.env.AI_MODEL || s.model || 'gpt-4o-mini',
    apiKey: override?.apiKey ?? getApiKey(),
  };
}

function chatEndpoint(baseUrl: string): string {
  const b = baseUrl.replace(/\/+$/, '');
  if (/\/chat\/completions$/.test(b)) return b;
  if (/\/v1$/.test(b)) return `${b}/chat/completions`;
  return `${b}/v1/chat/completions`;
}

function timeout(ms: number): AbortSignal {
  if (typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal) {
    return AbortSignal.timeout(ms);
  }
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
}

const SYSTEM_PROMPT = `你是一位顶尖的演示文稿策略师与中文文案，服务过发布会、董事会汇报和 TED 式演讲。
你的任务不是堆砌信息，而是设计一条清晰的叙事线：让人愿意听、听得懂、记得住、愿意行动。
你只输出合法 JSON，不输出 Markdown 代码块，不解释。`;

function buildPrompt(brief: Brief): string {
  const count = Math.min(16, Math.max(6, brief.slideCount || 10));
  const source = (brief.sourceText || '').trim().slice(0, 6000);
  return `请为下面这场演示生成一套可以直接放映的幻灯片。

【主题】${brief.topic}
【受众】${brief.audience || '通用听众'}
【场合/目的】${brief.purpose || '分享'}
【期望页数】正好 ${count} 页
【语气】${toneName(brief.tone)}
【语言】简体中文
${brief.extra ? `【补充要求】${brief.extra}` : ''}
${source ? `【参考素材】请优先使用素材中的事实与观点，不要编造具体数字：\n${source}` : ''}

结构要求：
1. 第 1 页必须是 cover（封面），第 2 页是 agenda（目录），最后 1 页是 closing（结尾）。
2. 中间使用 1–3 个 section（章节页）划分叙事段落，每个 section 后面跟 2–4 页内容页。
3. 内容页从 bullets / twoColumn / quote / stats / timeline 中选择，版式要有节奏变化，不要连续三页同一版式。
4. 全部 ${count} 页，页数必须准确。

文案要求：
- 标题是一句有判断力的话，不超过 20 个汉字，不要用“关于……的思考”这种空标题。
- bullets 每页 2–4 条，每条 14–38 个汉字，是完整判断，不是关键词。
- twoColumn 的 subtitle 是一句核心结论；bullets 是 3 条支撑。
- stats 必须正好 3 个 metrics，value 用短数字（如 3、90天、2×），label 说明它是什么，note 补充口径。
- timeline 3–4 个 milestones，when 是阶段名或周期，title 是动作，text 是完成标准。
- quote 的 title 就是那句金句（不超过 32 字），quoteBy 写一句出处/立场。
- cover 的 subtitle 说清楚这场演示对听众的价值，kicker 用“场合 · 年份”。
- 每页 note 写 30–70 字演讲提示：这一页要强调什么、怎么过渡，不要复述页面文字。
- 不要编造具体统计数据、客户名或奖项；没有依据时用结构性判断代替。
- 中文标点，避免“赋能、抓手、闭环”等空话堆砌，除非确实需要。

JSON 结构（严格按此字段）：
{
  "title": "整套演示的标题",
  "subtitle": "一句话副标题",
  "slides": [
    {
      "layout": "cover",
      "kicker": "工作汇报 · 2026",
      "title": "封面主标题",
      "subtitle": "对听众的价值",
      "bullets": [],
      "note": "演讲提示"
    },
    {
      "layout": "stats",
      "kicker": "SIGNALS / 信号",
      "title": "三个信号",
      "metrics": [{"value":"3","label":"个变化","note":"口径"}],
      "note": "演讲提示"
    }
  ]
}`;
}

function toneName(tone: Brief['tone']): string {
  const map: Record<string, string> = {
    confident: '笃定有力，结论先行，短句为主',
    warm: '温暖真诚，像面对面聊天',
    sharp: '锐利直接，敢于给出鲜明判断',
    academic: '理性严谨，逻辑与证据优先',
    inspiring: '鼓舞人心，有画面感与号召力',
  };
  return map[tone] || map.confident;
}

export interface AiResult {
  raw: string;
  deck: ReturnType<typeof normalizeDeck>;
  engine: ProviderId;
}

export async function generateWithProvider(
  brief: Brief,
  provider: ResolvedProvider,
): Promise<AiResult> {
  if (provider.provider === 'demo') throw new Error('demo provider does not call a model');
  const prompt = buildPrompt(brief);
  const text = await callModel(provider, [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: prompt },
  ]);
  const json = extractJson(text);
  const deck = normalizeDeck(json, brief.themeId);
  if (!deck.slides.length) throw new Error('模型没有返回有效的幻灯片');
  return { raw: text, deck, engine: provider.provider };
}

async function callModel(
  provider: ResolvedProvider,
  messages: { role: string; content: string }[],
): Promise<string> {
  if (provider.provider === 'ollama') {
    return callOllama(provider, messages);
  }
  return callOpenAi(provider, messages);
}

async function callOpenAi(
  provider: ResolvedProvider,
  messages: { role: string; content: string }[],
): Promise<string> {
  if (!provider.apiKey) {
    throw new Error('未配置 API Key，请先在设置中填写');
  }
  const url = chatEndpoint(provider.baseUrl);
  const payload = {
    model: provider.model,
    messages,
    temperature: 0.75,
    response_format: { type: 'json_object' },
  };
  let res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify(payload),
    signal: timeout(150000),
  }).catch((e) => {
    throw new Error(`无法连接模型服务：${(e as Error).message}`);
  });
  if (!res.ok && (res.status === 400 || res.status === 422)) {
    // Some OpenAI-compatible gateways do not support response_format.
    const { response_format: _drop, ...fallback } = payload;
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify(fallback),
      signal: timeout(150000),
    });
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`模型返回 ${res.status}：${body.slice(0, 300) || res.statusText}`);
  }
  const data = (await res.json()) as any;
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('模型返回了空内容');
  }
  return content;
}

async function callOllama(
  provider: ResolvedProvider,
  messages: { role: string; content: string }[],
): Promise<string> {
  const url = `${provider.baseUrl}/api/chat`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: provider.model,
      messages,
      stream: false,
      format: 'json',
      options: { temperature: 0.7, num_ctx: 8192 },
    }),
    signal: timeout(240000),
  }).catch((e) => {
    throw new Error(`无法连接本地模型：${(e as Error).message}`);
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`本地模型返回 ${res.status}：${body.slice(0, 200)}`);
  }
  const data = (await res.json()) as any;
  const content = data?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('本地模型返回了空内容');
  }
  return content;
}

export function extractJson(text: string): unknown {
  let t = text.replace(/<think[\s\S]*?<\/think>/gi, '').trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  try {
    return JSON.parse(t);
  } catch {
    throw new Error('模型输出不是合法 JSON，请重试或更换模型');
  }
}

export async function testProvider(provider: ResolvedProvider): Promise<{ ok: boolean; message: string }> {
  if (provider.provider === 'demo') {
    return { ok: true, message: '内置演示引擎已就绪，无需联网或密钥。' };
  }
  try {
    if (provider.provider === 'ollama') {
      const res = await fetch(`${provider.baseUrl}/api/tags`, { signal: timeout(8000) });
      if (!res.ok) throw new Error(`Ollama 返回 ${res.status}`);
      const data = (await res.json()) as any;
      const names: string[] = (data?.models ?? []).map((m: any) => m.name);
      const hit = names.find((n) => n === provider.model || n.startsWith(`${provider.model}:`));
      return hit
        ? { ok: true, message: `已连接本地 Ollama，找到模型 ${hit}。` }
        : {
            ok: true,
            message: `已连接 Ollama，但未找到 ${provider.model}。可用：${names.slice(0, 4).join('、') || '无'}`,
          };
    }
    if (!provider.apiKey) return { ok: false, message: '请先填写 API Key。' };
    const url = provider.baseUrl.replace(/\/+$/, '').replace(/\/v1$/, '') + '/v1/models';
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${provider.apiKey}` },
      signal: timeout(12000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      return { ok: false, message: `连接失败（${res.status}）：${body.slice(0, 160)}` };
    }
    const data = (await res.json()) as any;
    const models: string[] = (data?.data ?? []).map((m: any) => m.id);
    return {
      ok: true,
      message: `连接成功，可用模型 ${models.length} 个${models.includes(provider.model) ? `，包含 ${provider.model}` : ''}。`,
    };
  } catch (e) {
    return { ok: false, message: `连接失败：${(e as Error).message}` };
  }
}

/** Ask the configured model to rewrite one slide. Falls back to a local edit. */
export async function assistWithProvider(
  slide: Slide,
  action: 'polish' | 'expand' | 'shorten' | 'note',
  provider: ResolvedProvider,
): Promise<Partial<Slide> | null> {
  if (provider.provider === 'demo') return null;
  const task: Record<string, string> = {
    polish: '润色标题和每一条要点：更具体、更有判断力，长度不变或略短。',
    expand: '把要点扩写到 4–5 条，每条给出更具体的解释。',
    shorten: '把标题压到 16 字内、每条要点压到 24 字内，保留核心意思。',
    note: '为这一页写一段 40–70 字的演讲提示，告诉讲者强调什么、如何过渡。',
  };
  const prompt = `请针对下面这一页幻灯片执行任务：${task[action]}

${JSON.stringify(
    { layout: slide.layout, title: slide.title, subtitle: slide.subtitle, bullets: slide.bullets, metrics: slide.metrics, note: slide.note },
    null,
    2,
  )}

只输出 JSON，字段可以是 title, subtitle, bullets, note（按需返回，不要额外解释）。`;
  const text = await callModel(provider, [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: prompt },
  ]);
  const parsed = extractJson(text) as any;
  const out: Partial<Slide> = {};
  if (typeof parsed.title === 'string' && parsed.title.trim()) out.title = parsed.title.trim().slice(0, 120);
  if (Array.isArray(parsed.bullets)) {
    out.bullets = parsed.bullets
      .map((x: unknown) => String(x).trim())
      .filter(Boolean)
      .slice(0, 6);
  }
  if (typeof parsed.subtitle === 'string') out.subtitle = parsed.subtitle.trim().slice(0, 220);
  if (typeof parsed.note === 'string' && parsed.note.trim()) out.note = parsed.note.trim().slice(0, 600);
  return out;
}
