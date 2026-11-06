import type { Deck, Slide, SlideLayout } from './types';

export function uid(prefix = 's'): string {
  const c = globalThis.crypto;
  if (c && 'randomUUID' in c) return `${prefix}_${c.randomUUID().slice(0, 8)}`;
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/** Visual weight of a mixed CJK / latin string. CJK glyphs count as 1, latin as ~0.55. */
export function textWeight(text: string): number {
  let n = 0;
  for (const ch of text) {
    n += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.55;
  }
  return n;
}

/** Insert one visual line break near the middle so wrapped display titles balance. */
export function balanceTitle(text: string, threshold = 16): string {
  if (!text || text.includes('\n') || textWeight(text) <= threshold) return text;
  const chars = Array.from(text);
  const target = chars.length / 2;
  let best = -1;
  let bestScore = Infinity;
  const candidates: number[] = [];
  chars.forEach((ch, i) => {
    if ('：:，,。；;、·—–-'.includes(ch)) candidates.push(i + 1);
    else if (ch === ' ') candidates.push(i);
  });
  for (const idx of candidates) {
    if (idx < 3 || idx > chars.length - 2) continue;
    const score = Math.abs(idx - target);
    if (score < bestScore) {
      bestScore = score;
      best = idx;
    }
  }
  if (best === -1) {
    // Prefer a space close to the middle. Never split a short title just for
    // the sake of balancing: a bad break is worse than a natural wrap.
    const spaces = chars.map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 2 && i < chars.length - 2);
    const nearMiddle = spaces.filter((i) => Math.abs(i - target) <= chars.length * 0.18);
    if (nearMiddle.length) {
      best = nearMiddle.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
    } else if (textWeight(text) >= 24) {
      best = Math.max(2, Math.floor(target));
    }
  }
  if (best === -1) return text;
  const head = chars.slice(0, best).join('').trimEnd();
  const tail = chars.slice(best).join('').trimStart();
  if (!head || !tail) return text;
  return `${head}\n${tail}`;
}

export function fitDisplayTitle(text: string, base = 76): number {
  const w = textWeight(text);
  if (w <= 15) return base;
  if (w <= 22) return Math.round(base * 0.86);
  if (w <= 30) return Math.round(base * 0.74);
  if (w <= 40) return Math.round(base * 0.62);
  return Math.round(base * 0.54);
}

export function fitBodyTitle(text: string, base = 54): number {
  const w = textWeight(text);
  if (w <= 19) return base;
  if (w <= 26) return Math.round(base * 0.86);
  if (w <= 34) return Math.round(base * 0.76);
  if (w <= 44) return Math.round(base * 0.66);
  return Math.round(base * 0.58);
}

export function fitBulletSize(bullets: string[]): number {
  if (!bullets.length) return 22;
  const max = Math.max(...bullets.map(textWeight));
  if (bullets.length >= 5 || max > 42) return 18;
  if (bullets.length === 4 || max > 32) return 20;
  return 23;
}

export function createBlankSlide(layout: SlideLayout, index = 0): Slide {
  const base: Slide = {
    id: uid('sl'),
    layout,
    title: '',
    subtitle: '',
    kicker: '',
    bullets: [],
    note: '',
    variant: index % 3,
  };
  switch (layout) {
    case 'cover':
      return {
        ...base,
        title: '一个值得被认真讲述的想法',
        subtitle: '在这里写一句能让人想继续听下去的副标题。',
        kicker: 'SLIDECRAFT · 2026',
      };
    case 'agenda':
      return {
        ...base,
        kicker: '目录 / AGENDA',
        title: '今天，我们聊三件事',
        bullets: ['问题的来龙去脉', '我们的判断与方法', '接下来可以做什么'],
      };
    case 'section':
      return {
        ...base,
        kicker: '第一章',
        title: '为什么是现在',
        subtitle: '环境、能力与期待，正在同时发生变化。',
      };
    case 'bullets':
      return {
        ...base,
        kicker: '关键洞察',
        title: '三个正在发生的变化',
        bullets: ['第一条：写出一个具体、可被验证的判断', '第二条：解释它为什么与你有关', '第三条：给出下一步可执行的建议'],
      };
    case 'twoColumn':
      return {
        ...base,
        kicker: '核心观点',
        title: '真正的机会，藏在被忽略的细节里',
        subtitle: '把复杂问题拆到足够小，答案往往会自己浮现。',
        bullets: ['看清现状：哪些假设已经失效', '找到杠杆：哪里投入能带来最大改变', '建立闭环：如何用最小成本验证'],
      };
    case 'quote':
      return {
        ...base,
        kicker: '一句话',
        title: '不是所有问题都需要答案，但所有答案都需要一个好问题。',
        quoteBy: '— 本次分享的核心主张',
      };
    case 'stats':
      return {
        ...base,
        kicker: '关键指标',
        title: '三个数字，看清这件事的分量',
        metrics: [
          { value: '3', label: '个结构性变化', note: '环境 / 能力 / 标准' },
          { value: '90', label: '天完成第一轮验证', note: '以最小闭环换取反馈' },
          { value: '1', label: '个必须打赢的主战场', note: '集中资源，形成结果' },
        ],
      };
    case 'timeline':
      return {
        ...base,
        kicker: '行动计划',
        title: '90 天，把想法变成可验证的结果',
        milestones: [
          { when: '第 1–2 周', title: '对齐目标', text: '统一衡量标准' },
          { when: '第 3–6 周', title: '做出原型', text: '跑通最小闭环' },
          { when: '第 7–10 周', title: '真实测试', text: '拿到一线反馈' },
          { when: '第 11–13 周', title: '复盘放大', text: '决定加码或转向' },
        ],
      };
    case 'closing':
      return {
        ...base,
        kicker: 'THANK YOU',
        title: '谢谢你的时间',
        subtitle: '如果你也在思考同样的问题，欢迎会后继续聊。',
        bullets: ['hello@slidecraft.studio'],
      };
  }
}

export function normalizeDeck(input: unknown, themeId: string): Deck {
  const raw = (input ?? {}) as Record<string, unknown>;
  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  const slides: Slide[] = rawSlides.slice(0, 20).map((item, i) => {
    const s = (item ?? {}) as Record<string, unknown>;
    const layout = isLayout(s.layout) ? s.layout : defaultLayoutForIndex(i);
    return {
      id: typeof s.id === 'string' && s.id ? s.id : uid('sl'),
      layout,
      title: cleanText(s.title, 180) || createBlankSlide(layout, i).title,
      subtitle: cleanText(s.subtitle, 260),
      kicker: cleanText(s.kicker, 60),
      bullets: cleanList(s.bullets, 6),
      note: cleanText(s.note, 600),
      metrics: Array.isArray(s.metrics)
        ? s.metrics.slice(0, 4).map((m) => {
            const mm = (m ?? {}) as Record<string, unknown>;
            return {
              value: cleanText(mm.value, 16),
              label: cleanText(mm.label, 40),
              note: cleanText(mm.note, 80),
            };
          })
        : undefined,
      quote: cleanText(s.quote, 220),
      quoteBy: cleanText(s.quoteBy, 80),
      milestones: Array.isArray(s.milestones)
        ? s.milestones.slice(0, 5).map((m) => {
            const mm = (m ?? {}) as Record<string, unknown>;
            return {
              when: cleanText(mm.when, 24),
              title: cleanText(mm.title, 48),
              text: cleanText(mm.text, 100),
            };
          })
        : undefined,
      variant: typeof s.variant === 'number' ? s.variant : i % 3,
    };
  });

  if (!slides.length) {
    slides.push(createBlankSlide('cover'), createBlankSlide('bullets', 1), createBlankSlide('closing', 2));
  }

  return {
    title: cleanText(raw.title, 120) || slides[0].title || '未命名演示',
    subtitle: cleanText(raw.subtitle, 200),
    themeId,
    slides,
  };
}

export function defaultLayoutForIndex(i: number): SlideLayout {
  if (i === 0) return 'cover';
  return 'bullets';
}

export function isLayout(v: unknown): v is SlideLayout {
  return (
    typeof v === 'string' &&
    ['cover', 'agenda', 'section', 'bullets', 'twoColumn', 'quote', 'stats', 'timeline', 'closing'].includes(v)
  );
}

function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  return String(v).replace(/\s+/g, ' ').trim().slice(0, max);
}

function cleanList(v: unknown, max: number): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => cleanText(x, 120))
    .filter(Boolean)
    .slice(0, max);
}

export function countWords(deck: Deck): number {
  return deck.slides.reduce((n, s) => {
    return (
      n +
      textWeight(
        [s.title, s.subtitle ?? '', ...s.bullets, s.quote ?? ''].join(' '),
      )
    );
  }, 0);
}

export function sampleDeck(themeId: string): Deck {
  const cover = createBlankSlide('cover');
  const stats = createBlankSlide('stats', 1);
  const quote = createBlankSlide('quote', 2);
  return {
    title: '把复杂的事，讲清楚',
    subtitle: 'SlideCraft 示例演示',
    themeId,
    slides: [
      {
        ...cover,
        kicker: 'SLIDECRAFT · AI DECK',
        title: '把复杂的事，\n讲清楚',
        subtitle: '从一句想法，到一套完整的叙事结构。',
      },
      {
        ...stats,
        title: '好演示，不靠堆信息',
        metrics: [
          { value: '1', label: '个核心主张', note: '一页只讲一件事' },
          { value: '3–5', label: '个支撑要点', note: '少即是多' },
          { value: '16:9', label: '可编辑版式', note: '导出即可用' },
        ],
      },
      {
        ...quote,
        title: '先想清楚要说什么，再决定怎么好看。',
        quoteBy: '— SlideCraft 设计原则',
      },
    ],
  };
}
