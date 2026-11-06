import type { Brief, Deck, Metric, Milestone, Slide, SlideLayout } from '../shared/types';
import { createBlankSlide, textWeight, uid } from '../shared/layouts';

const CJK = /[\u3000-\u9fff\uff00-\uffef]/;

function clean(s: string, max = 60): string {
  return (s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function topicOf(brief: Brief): string {
  return clean(brief.topic || '一个值得被认真讲述的想法', 80);
}

function audienceOf(brief: Brief): string {
  return clean(brief.audience || '正在关注这件事的人', 40);
}

function quoted(s: string): string {
  return `「${s}」`;
}

interface SectionPlan {
  kicker: string;
  title: string;
  subtitle: string;
  agenda: string;
  pool: ((brief: Brief) => Slide)[];
}

function s(
  layout: SlideLayout,
  patch: Partial<Slide>,
): Slide {
  const base = createBlankSlide(layout, Math.floor(Math.random() * 3));
  return { ...base, ...patch, id: uid('sl') };
}

/** Pull the most self-contained sentences out of pasted source material. */
function extractSentences(text: string): string[] {
  const cleaned = (text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ');
  const parts = cleaned
    .split(/(?<=[。！？!?；;])\s*|\n+/)
    .map((x) => x.replace(/^[\s\-•·\d.、)）]+/, '').trim())
    .filter((x) => x.length >= 14 && x.length <= 90);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const key = p.slice(0, 18);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
    if (out.length >= 12) break;
  }
  return out;
}

function clip(sentence: string, max = 52): string {
  const s2 = sentence.replace(/[。；;]$/, '');
  if (textWeight(s2) <= max) return s2;
  return `${Array.from(s2).slice(0, Math.floor(max * 0.92)).join('')}…`;
}

function sectionPlans(brief: Brief): SectionPlan[] {
  const T = topicOf(brief);
  const A = audienceOf(brief);
  const sharedSource = extractSentences(brief.sourceText || '');
  const sourceBullets = sharedSource.slice(0, 3).map((x) => clip(x, 44));

  const why: SectionPlan = {
    kicker: '01 / 背景',
    title: '为什么是现在',
    subtitle: `${quoted(T)}，正在从“可选项”变成“必答题”。`,
    agenda: '为什么值得现在讨论',
    pool: [
      (b) =>
        s('bullets', {
          kicker: 'CONTEXT / 现状',
          title: '三个正在发生的变化',
          bullets: [
            `${audienceOf(b)}的期待变了：从“有没有”转向“是否真正有用”`,
            `围绕${quoted(topicOf(b))}的讨论，正在从概念走向具体场景`,
            '真正的门槛不再是信息，而是把信息变成行动的能力',
          ],
          note: '先把共识建立起来：不是又多了一个新概念，而是评价标准真的变了。语速放慢，逐条讲。',
        }),
      (b) =>
        s('stats', {
          kicker: 'SIGNALS / 信号',
          title: '三个信号，指向同一个方向',
          metrics: [
            { value: '3', label: '个变化同时发生', note: '环境 / 工具 / 评价标准' },
            { value: '1', label: '个被低估的变量', note: '人的使用方式' },
            { value: '0', label: '条可以照搬的旧路径', note: '经验需要重新校准' },
          ],
          note: '数字不需要念出来，重点是指出它们共同指向的那件事。',
        }),
      (b) =>
        s('twoColumn', {
          kicker: 'PERSPECTIVE / 视角',
          title: '被低估的关键变量',
          subtitle: `${quoted(topicOf(b))}的上限，不取决于工具，而取决于使用它的人。`,
          bullets: [
            '同样的条件，不同的组织，结果可能相差数倍',
            '差距不在“有没有”，而在“怎么用、谁来用、用到哪里”',
            '先改变工作方式，再谈规模与效率',
          ],
          note: '这页是全场的转折点：把注意力从工具拉回到人。',
        }),
      (b) =>
        s('quote', {
          kicker: 'A THOUGHT',
          title: '当工具变得人人可得，判断力就成了唯一的稀缺品。',
          quoteBy: `— 关于${quoted(topicOf(b))}的一个判断`,
        }),
    ],
  };

  const how: SectionPlan = {
    kicker: '02 / 方法',
    title: '我们怎么做',
    subtitle: '把判断变成路径，把路径拆成动作。',
    agenda: '我们的判断与方法',
    pool: [
      (b) =>
        s('twoColumn', {
          kicker: 'METHOD / 方法',
          title: '把判断变成路径',
          subtitle: '先做减法，再做闭环。',
          bullets: [
            '聚焦：只解决一个最痛、最具体的问题',
            '拆解：把目标拆成可以被验证的假设',
            '迭代：用真实反馈替代内部争论',
          ],
          note: '强调“一个”：资源越集中，反馈越快，学习越值钱。',
        }),
      (b) =>
        s('timeline', {
          kicker: 'PLAYBOOK / 路径',
          title: '四步，跑通最小闭环',
          milestones: [
            { when: 'STEP 01', title: '定义问题', text: '写清楚为谁解决什么' },
            { when: 'STEP 02', title: '做出原型', text: '够用就好，不求完整' },
            { when: 'STEP 03', title: '真实测试', text: '让目标用户直接用' },
            { when: 'STEP 04', title: '复盘放大', text: '留下方法，再谈规模' },
          ],
          note: '每一步都要有明确的完成标准，否则“闭环”只是口号。',
        }),
      (b) =>
        s('bullets', {
          kicker: 'DETAILS / 细节',
          title: '三个容易被忽略的细节',
          bullets: [
            '目标要小到可以在一周内看到第一轮反馈',
            '指标要少到所有人都能记住，并且愿意每天看',
            '复盘要快，不要等到项目结束才开始总结',
          ],
          note: '这些细节决定方法能不能落地，可以结合团队现状举例。',
        }),
      (b) =>
        s('stats', {
          kicker: 'METRICS / 衡量',
          title: '衡量进展的三个指标',
          metrics: [
            { value: '7天', label: '拿到第一个反馈闭环', note: '速度优先于完美' },
            { value: '3个', label: '真正被关注的指标', note: '少而稳定' },
            { value: '1页', label: '能向任何人讲清楚的结论', note: '共识的载体' },
          ],
          note: '指标不是越多越好，能指导动作的才叫指标。',
        }),
      (b) =>
        s('quote', {
          kicker: 'A THOUGHT',
          title: '复杂不是问题，模糊才是。',
          quoteBy: `— 把${quoted(topicOf(b))}讲清楚的第一步`,
        }),
    ],
  };

  const next: SectionPlan = {
    kicker: '03 / 行动',
    title: '接下来会发生什么',
    subtitle: '从今天开始，用 90 天验证一个更大的可能。',
    agenda: '接下来可以做什么',
    pool: [
      (b) =>
        s('timeline', {
          kicker: 'ROADMAP / 路线图',
          title: '90 天，把想法变成结果',
          milestones: [
            { when: '第 1–2 周', title: '对齐目标', text: '确认同一个成功定义' },
            { when: '第 3–6 周', title: '做出原型', text: '跑通一个真实场景' },
            { when: '第 7–10 周', title: '扩大测试', text: '收集一线反馈' },
            { when: '第 11–13 周', title: '复盘决策', text: '加码、调整或停止' },
          ],
          note: '把路线图讲成承诺：每个阶段结束时，必须做出一个决定。',
        }),
      (b) =>
        s('bullets', {
          kicker: 'ALIGNMENT / 对齐',
          title: '需要对齐的三件事',
          bullets: [
            '目标：大家说的是不是同一个“成功”',
            '边界：为了做成这件事，什么暂时不做',
            '节奏：什么时候复盘，最后由谁来拍板',
          ],
          note: '这一页可以现场确认：三个问题里，哪一个最难对齐？',
        }),
      (b) =>
        s('stats', {
          kicker: 'SUCCESS / 成功标准',
          title: '怎么判断这件事做对了',
          metrics: [
            { value: '1套', label: '可复用的方法', note: '不依赖某个人' },
            { value: '3个', label: '被改变的行为', note: '真实发生，而非口头认同' },
            { value: '90天', label: '形成稳定节奏', note: '从项目变成能力' },
          ],
          note: '真正的成功不是做完了，而是下一次可以做得更快。',
        }),
      (b) =>
        s('bullets', {
          kicker: 'START SMALL / 从小开始',
          title: '今天就可以做的三件小事',
          bullets: [
            '写下一个你愿意用 90 天验证的具体问题',
            '找到一个真实的用户，约一次 30 分钟的对话',
            '把下一次复盘的时间，现在就写进日历',
          ],
          note: '结尾前留一个具体的行动，让听众带着任务离开。',
        }),
      (b) =>
        s('quote', {
          kicker: 'A THOUGHT',
          title: '最好的开始时间，是上一件事刚结束的时候。',
          quoteBy: '— 给你的一个邀请',
        }),
    ],
  };

  // Put the quote earlier in the method section so a 12-page deck gets a
  // deliberate pause before the action plan.
  how.pool = [how.pool[0], how.pool[4], how.pool[1], how.pool[2], how.pool[3]];

  if (sourceBullets.length >= 2) {
    why.pool.unshift((b) =>
      s('bullets', {
        kicker: 'FROM YOUR MATERIAL / 材料',
        title: '材料里的几个关键事实',
        bullets: sourceBullets,
        note: '这一页来自你粘贴的素材，可以继续替换成更精确的数字或引用。',
      }),
    );
  }

  return [why, how, next];
}

export function buildFallbackDeck(brief: Brief): Deck {
  const T = topicOf(brief);
  const A = audienceOf(brief);
  const total = clamp(brief.slideCount || 10, 6, 16);
  const plans = sectionPlans(brief);
  const sectionCount = total <= 7 ? 1 : total <= 11 ? 2 : 3;
  const sections = plans.slice(0, sectionCount);
  const contentCount = Math.max(2, total - 3 - sectionCount);

  const counts = new Array(sectionCount).fill(0);
  for (let i = 0; i < contentCount; i++) counts[i % sectionCount] += 1;

  const slides: Slide[] = [];
  const cover: Slide = {
    ...createBlankSlide('cover'),
    id: uid('sl'),
    kicker: `${brief.purpose || '分享'} · ${new Date().getFullYear()}`,
    title: T,
    subtitle: `面向${A}的${brief.purpose || '一次分享'}：一次关于${quoted(T)}的完整思考。`,
    note: `开场不要急着讲内容。先用一句话说清楚：今天这场分享，能帮${A}解决什么问题。`,
  };
  slides.push(cover);

  slides.push({
    ...createBlankSlide('agenda'),
    id: uid('sl'),
    kicker: '目录 / AGENDA',
    title: sectionCount === 1 ? '今天，只讲两件事' : `今天，讲清${sectionCount === 2 ? '两' : '三'}件事`,
    bullets: sections.map((x) => x.agenda),
    note: '用 20 秒交代结构，让听众知道什么时候该集中注意力。',
  });

  sections.forEach((section, i) => {
    slides.push({
      ...createBlankSlide('section'),
      id: uid('sl'),
      kicker: section.kicker,
      title: section.title,
      subtitle: section.subtitle,
      note: `进入第 ${i + 1} 部分。先给结论，再展开论据。`,
    });
    const n = counts[i];
    for (let j = 0; j < n; j++) {
      const factory = section.pool[j % section.pool.length];
      const slide = factory(brief);
      // Avoid repeating a title if a section needs more slides than its pool.
      if (slides.some((x) => x.title === slide.title)) {
        slide.title = `${slide.title}（续）`;
      }
      slides.push(slide);
    }
  });

  slides.push({
    ...createBlankSlide('closing'),
    id: uid('sl'),
    kicker: 'THANK YOU / Q&A',
    title: '谢谢你的时间',
    subtitle: `如果也在思考${quoted(T)}，欢迎会后继续聊。`,
    bullets: ['接下来，交给讨论。'],
    note: '停在最后一页，不要急着关投影。留出提问时间，并重复一次核心主张。',
  });

  const deck: Deck = {
    title: T,
    subtitle: `面向${A} · ${brief.purpose || '分享'}`,
    themeId: brief.themeId,
    slides,
  };
  return deck;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function localAssist(
  slide: Slide,
  action: 'polish' | 'expand' | 'shorten' | 'note',
): Partial<Slide> {
  if (action === 'note') {
    const body = slide.bullets.length
      ? `这一页的讲法是：先给出结论「${slide.title}」，再用 ${slide.bullets.length} 个要点展开。`
      : `这一页是「${slide.title}」。停两秒，让听众消化，再进入下一页。`;
    return {
      note: `${body} 建议控制在 45 秒内，不要照读页面。`,
    };
  }
  if (action === 'shorten') {
    return {
      title: shorten(slide.title, 18),
      bullets: slide.bullets.map((b) => shorten(b, 20)),
    };
  }
  if (action === 'expand') {
    const extras = [
      '这件事为什么重要：它直接决定了结果能不能被复用',
      '一个具体例子：把抽象判断落到一个真实场景里',
      '一个提醒：别让方法本身变成新的负担',
    ];
    return {
      bullets: [...slide.bullets, ...extras].slice(0, 5),
    };
  }
  // polish
  return {
    title: polish(slide.title),
    bullets: slide.bullets.map((b) => polish(b)),
  };
}

function polish(s: string): string {
  return s
    .replace(/非常|十分|比较|稍微/g, '')
    .replace(/我们可以/g, '我们可以')
    .replace(/\s+/g, ' ')
    .trim();
}

function shorten(s: string, max: number): string {
  const chars = Array.from(s);
  if (chars.length <= max) return s;
  return `${chars.slice(0, max - 1).join('')}…`;
}
