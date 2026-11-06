import PptxGenJS from 'pptxgenjs';
import type { Deck, Slide, Theme } from '../shared/types';
import { balanceTitle, fitBodyTitle, fitBulletSize, fitDisplayTitle, textWeight } from '../shared/layouts';

const W_IN = 13.333;
const H_IN = 7.5;
const PX = 96;

const px = (v: number): number => Number((v / PX).toFixed(3));
const pt = (v: number): number => Number((v * 0.75).toFixed(1));

function hex(c: string): string {
  return c.replace('#', '').toUpperCase();
}

function mix(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return `${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`.toUpperCase();
}

function parseHex(c: string): { r: number; g: number; b: number } {
  const s = c.replace('#', '');
  return {
    r: parseInt(s.slice(0, 2), 16) || 0,
    g: parseInt(s.slice(2, 4), 16) || 0,
    b: parseInt(s.slice(4, 6), 16) || 0,
  };
}

interface Scheme {
  bg: string;
  ink: string;
  muted: string;
  line: string;
  surface: string;
  accent: string;
  accentInk: string;
}

function heroScheme(theme: Theme): Scheme {
  const c = theme.colors;
  if (theme.hero === 'dark') {
    return {
      bg: c.ink,
      ink: c.bg,
      muted: mix(c.bg, c.ink, 0.5),
      line: mix(c.bg, c.ink, 0.72),
      surface: mix(c.bg, c.ink, 0.86),
      accent: c.bg,
      accentInk: c.ink,
    };
  }
  if (theme.hero === 'accent') {
    return {
      bg: c.accent,
      ink: c.accentInk,
      muted: mix(c.accentInk, c.accent, 0.5),
      line: mix(c.accentInk, c.accent, 0.68),
      surface: mix(c.accentInk, c.accent, 0.86),
      accent: c.accentInk,
      accentInk: c.accent,
    };
  }
  return {
    bg: c.bg,
    ink: c.ink,
    muted: c.muted,
    line: c.line,
    surface: c.surface,
    accent: c.accent,
    accentInk: c.accentInk,
  };
}

function normalScheme(theme: Theme): Scheme {
  return { ...theme.colors, accent: theme.colors.accent, accentInk: theme.colors.accentInk };
}

interface Ctx {
  pptx: PptxGenJS;
  slide: PptxGenJS.Slide;
  theme: Theme;
  deck: Deck;
  index: number;
  total: number;
  slideData: Slide;
}

function addText(
  slide: PptxGenJS.Slide,
  text: string,
  opts: PptxGenJS.TextPropsOptions,
): void {
  slide.addText(text ?? '', {
    margin: 0,
    breakLine: false,
    fit: 'none',
    valign: 'top',
    ...opts,
  } as PptxGenJS.TextPropsOptions);
}

function addRect(
  slide: PptxGenJS.Slide,
  kind: 'rect' | 'roundRect' | 'ellipse',
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  opts: Partial<PptxGenJS.ShapeProps> = {},
): void {
  slide.addShape(kind as PptxGenJS.SHAPE_NAME, {
    x: px(x),
    y: px(y),
    w: px(w),
    h: px(h),
    fill: { color: hex(fill) },
    line: { color: hex(fill), width: 0 },
    ...opts,
  });
}

function addLine(
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  color: string,
  width = 1,
  transparency = 0,
): void {
  slide.addShape('line' as PptxGenJS.SHAPE_NAME, {
    x: px(x),
    y: px(y),
    w: px(w),
    h: 0,
    line: { color: hex(color), width, transparency },
  });
}

function chrome(ctx: Ctx, scheme: Scheme, opts: { cover?: boolean; hero?: boolean } = {}): void {
  const { slide, theme, index, total } = ctx;
  const page = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  if (!opts.cover) {
    addRect(slide, 'rect', 88, 666, 18, 2, scheme.accent);
    addText(slide, 'SLIDECRAFT', {
      x: px(116),
      y: px(657),
      w: px(180),
      h: px(20),
      fontFace: theme.pptx.body,
      fontSize: pt(10),
      color: hex(scheme.muted),
      charSpacing: 2,
    });
  }
  addText(slide, page, {
    x: px(1120),
    y: px(657),
    w: px(72),
    h: px(20),
    align: 'right',
    fontFace: theme.pptx.body,
    fontSize: pt(10),
    color: hex(scheme.muted),
    charSpacing: 1,
  });
}

function kicker(ctx: Ctx, scheme: Scheme, y = 74): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  if (!s.kicker) return;
  addRect(ctx.slide, 'rect', 88, y + 8, 18, 2, scheme.accent);
  addText(slide, s.kicker.toUpperCase(), {
    x: px(116),
    y: px(y),
    w: px(600),
    h: px(22),
    fontFace: theme.pptx.body,
    fontSize: pt(11),
    color: hex(scheme.accent),
    charSpacing: 2.5,
  });
}

function slideTitle(
  ctx: Ctx,
  scheme: Scheme,
  text: string,
  opts: { x?: number; y?: number; w?: number; h?: number; size?: number } = {},
): void {
  const { slide, theme } = ctx;
  addText(slide, text, {
    x: px(opts.x ?? 88),
    y: px(opts.y ?? 116),
    w: px(opts.w ?? 1040),
    h: px(opts.h ?? 150),
    fontFace: theme.pptx.display,
    fontSize: pt(opts.size ?? fitBodyTitle(text, 54)),
    color: hex(scheme.ink),
    bold: theme.id === 'mono' || theme.id === 'noir' || theme.id === 'royal' || theme.id === 'ocean' || theme.id === 'forest',
    lineSpacingMultiple: 0.98,
    valign: 'top',
  });
}

function notes(ctx: Ctx): void {
  const n = ctx.slideData.note?.trim();
  if (n) ctx.slide.addNotes(n);
}

function cover(ctx: Ctx, scheme: Scheme): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const titleSize = fitDisplayTitle(s.title, 76);
  // geometric art
  addRect(slide, 'ellipse', 880, 150, 360, 360, theme.colors.accent);
  addRect(slide, 'ellipse', 988, 262, 232, 232, theme.colors.surface);
  slide.addShape('ellipse' as PptxGenJS.SHAPE_NAME, {
    x: px(900),
    y: px(170),
    w: px(300),
    h: px(300),
    fill: { color: hex(theme.colors.bg), transparency: 100 },
    line: { color: hex(theme.colors.ink), width: 1, transparency: 35 },
  });
  addRect(slide, 'roundRect', 900, 548, 300, 78, theme.colors.surface);
  addText(slide, 'AI GENERATED DECK', {
    x: px(924),
    y: px(566),
    w: px(260),
    h: px(20),
    fontFace: theme.pptx.body,
    fontSize: pt(10),
    color: hex(theme.colors.muted),
    charSpacing: 2,
  });
  addText(slide, `${new Date().getFullYear()} / 16:9`, {
    x: px(924),
    y: px(588),
    w: px(260),
    h: px(20),
    fontFace: theme.pptx.body,
    fontSize: pt(11),
    color: hex(theme.colors.ink),
  });
  // brand
  addRect(slide, 'rect', 88, 70, 16, 16, theme.colors.accent);
  addText(slide, 'SLIDECRAFT', {
    x: px(116),
    y: px(66),
    w: px(220),
    h: px(22),
    fontFace: theme.pptx.body,
    fontSize: pt(11),
    color: hex(theme.colors.ink),
    charSpacing: 2.5,
  });
  addText(slide, s.kicker || 'PRESENTATION', {
    x: px(88),
    y: px(176),
    w: px(700),
    h: px(24),
    fontFace: theme.pptx.body,
    fontSize: pt(11.5),
    color: hex(theme.colors.accent),
    charSpacing: 2.5,
  });
  addText(slide, balanceTitle(s.title, 10), {
    x: px(84),
    y: px(224),
    w: px(760),
    h: px(270),
    fontFace: theme.pptx.display,
    fontSize: pt(titleSize),
    color: hex(theme.colors.ink),
    bold: ['mono', 'noir'].includes(theme.id),
    lineSpacingMultiple: 0.96,
    valign: 'top',
  });
  addRect(slide, 'rect', 88, 508, 56, 4, theme.colors.accent);
  addText(slide, s.subtitle || ctx.deck.subtitle || '', {
    x: px(88),
    y: px(532),
    w: px(680),
    h: px(86),
    fontFace: theme.pptx.body,
    fontSize: pt(18),
    color: hex(theme.colors.muted),
    lineSpacingMultiple: 1.25,
    valign: 'top',
  });
  addLine(slide, 88, 640, 760, theme.colors.line, 1);
  addText(slide, ctx.deck.subtitle || 'SLIDECRAFT PRESENTS', {
    x: px(88),
    y: px(650),
    w: px(600),
    h: px(20),
    fontFace: theme.pptx.body,
    fontSize: pt(9.5),
    color: hex(theme.colors.muted),
    charSpacing: 1.5,
  });
  chrome(ctx, scheme, { cover: true });
}

function agenda(ctx: Ctx, scheme: Scheme): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  kicker(ctx, scheme);
  addText(slide, balanceTitle(s.title || '今天，我们聊几件事', 20), {
    x: px(88),
    y: px(150),
    w: px(410),
    h: px(200),
    fontFace: theme.pptx.display,
    fontSize: pt(48),
    color: hex(scheme.ink),
    bold: true,
    lineSpacingMultiple: 0.98,
  });
  addRect(slide, 'rect', 100, 362, 40, 3, theme.colors.accent);
  addText(slide, 'AGENDA', {
    x: px(88),
    y: px(382),
    w: px(300),
    h: px(24),
    fontFace: theme.pptx.body,
    fontSize: pt(11),
    color: hex(scheme.muted),
    charSpacing: 3,
  });
  const items = s.bullets.length ? s.bullets : ['背景与判断', '方法与路径', '行动与下一步'];
  const startY = 168;
  const gap = Math.min(118, 420 / items.length);
  items.forEach((item, i) => {
    const y = startY + i * gap;
    addText(slide, String(i + 1).padStart(2, '0'), {
      x: px(548),
      y: px(y + 2),
      w: px(50),
      h: px(34),
      fontFace: theme.pptx.display,
      fontSize: pt(20),
      color: hex(theme.colors.accent),
    });
    addText(slide, item, {
      x: px(614),
      y: px(y - 2),
      w: px(550),
      h: px(64),
      fontFace: theme.pptx.body,
      fontSize: pt(24),
      color: hex(scheme.ink),
      bold: true,
      valign: 'top',
    });
    addLine(slide, 548, y + 82, 610, theme.colors.line, 0.75, 30);
  });
  chrome(ctx, scheme);
}

function section(ctx: Ctx): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const scheme = heroScheme(theme);
  slide.background = { color: hex(scheme.bg) };
  const numMatch = (s.kicker || '').match(/(\d{1,2})/);
  const num = numMatch ? numMatch[1].padStart(2, '0') : String(ctx.index).padStart(2, '0');
  addText(slide, num, {
    x: px(760),
    y: px(120),
    w: px(440),
    h: px(440),
    fontFace: theme.pptx.display,
    fontSize: pt(300),
    color: hex(mix(scheme.ink, scheme.bg, 0.78)),
    bold: true,
    align: 'right',
    valign: 'middle',
  });
  addText(slide, s.kicker || 'SECTION', {
    x: px(88),
    y: px(94),
    w: px(600),
    h: px(24),
    fontFace: theme.pptx.body,
    fontSize: pt(11),
    color: hex(scheme.muted),
    charSpacing: 2.5,
  });
  addRect(slide, 'rect', 88, 230, 56, 4, scheme.ink);
  addText(slide, balanceTitle(s.title, 22), {
    x: px(84),
    y: px(262),
    w: px(780),
    h: px(220),
    fontFace: theme.pptx.display,
    fontSize: pt(fitDisplayTitle(s.title, 82)),
    color: hex(scheme.ink),
    bold: ['mono', 'noir', 'royal', 'ocean', 'forest'].includes(theme.id),
    lineSpacingMultiple: 0.96,
    valign: 'top',
  });
  if (s.subtitle) {
    addText(slide, s.subtitle, {
      x: px(88),
      y: px(512),
      w: px(660),
      h: px(90),
      fontFace: theme.pptx.body,
      fontSize: pt(17),
      color: hex(scheme.muted),
      lineSpacingMultiple: 1.3,
    });
  }
  chrome(ctx, scheme, { hero: true });
}

function bullets(ctx: Ctx, scheme: Scheme): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const items = s.bullets.length ? s.bullets : ['在这里写下第一条要点', '第二条要点', '第三条要点'];
  const size = fitBulletSize(items);
  const startY = 244;
  const itemH = Math.min(122, 392 / items.length);
  kicker(ctx, scheme);
  slideTitle(ctx, scheme, s.title, { y: 116, h: 110 });
  items.forEach((item, i) => {
    const y = startY + i * itemH;
    addText(slide, String(i + 1).padStart(2, '0'), {
      x: px(88),
      y: px(y + 5),
      w: px(44),
      h: px(26),
      fontFace: theme.pptx.body,
      fontSize: pt(11),
      color: hex(theme.colors.accent),
      charSpacing: 1,
    });
    addText(slide, item, {
      x: px(146),
      y: px(y - 2),
      w: px(1010),
      h: px(itemH - 28),
      fontFace: theme.pptx.body,
      fontSize: pt(size),
      color: hex(scheme.ink),
      lineSpacingMultiple: 1.15,
      valign: 'top',
    });
    if (i < items.length - 1) addLine(slide, 88, y + itemH - 20, 1054, theme.colors.line, 0.75, 25);
  });
  chrome(ctx, scheme);
}

function twoColumn(ctx: Ctx, scheme: Scheme): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  kicker(ctx, scheme);
  slideTitle(ctx, scheme, s.title, { x: 88, y: 116, w: 560, h: 170, size: 47 });
  const items = s.bullets.length ? s.bullets : ['第一条支撑', '第二条支撑', '第三条支撑'];
  const startY = 326;
  const gap = Math.min(98, 300 / items.length);
  items.forEach((item, i) => {
    const y = startY + i * gap;
    addRect(slide, 'rect', 88, y + 10, 18, 2, theme.colors.accent);
    addText(slide, item, {
      x: px(122),
      y: px(y),
      w: px(520),
      h: px(72),
      fontFace: theme.pptx.body,
      fontSize: pt(17),
      color: hex(scheme.ink),
      lineSpacingMultiple: 1.2,
      valign: 'top',
    });
  });
  // Core idea card
  addRect(slide, 'roundRect', 736, 96, 456, 520, theme.colors.accent, {
    rectRadius: 0.06,
  });
  addText(slide, 'CORE IDEA', {
    x: px(776),
    y: px(138),
    w: px(360),
    h: px(22),
    fontFace: theme.pptx.body,
    fontSize: pt(10.5),
    color: hex(theme.colors.accentInk),
    charSpacing: 2.5,
  });
  addText(slide, '“', {
    x: px(770),
    y: px(180),
    w: px(100),
    h: px(100),
    fontFace: theme.pptx.display,
    fontSize: pt(96),
    color: hex(theme.colors.accentInk),
    bold: true,
  });
  const statement = s.subtitle || '把复杂问题拆到足够小，答案往往会自己浮现。';
  addText(slide, statement, {
    x: px(780),
    y: px(286),
    w: px(368),
    h: px(230),
    fontFace: theme.pptx.display,
    fontSize: pt(fitDisplayTitle(statement, 28)),
    color: hex(theme.colors.accentInk),
    bold: true,
    lineSpacingMultiple: 1.12,
    valign: 'top',
  });
  addLine(slide, 780, 548, 80, theme.colors.accentInk, 1.5, 45);
  chrome(ctx, scheme);
}

function quote(ctx: Ctx, scheme: Scheme): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const text = s.title || '一句值得被记住的话。';
  addText(slide, '“', {
    x: px(88),
    y: px(60),
    w: px(200),
    h: px(200),
    fontFace: theme.pptx.display,
    fontSize: pt(190),
    color: hex(mix(theme.colors.accent, theme.colors.bg, 0.55)),
    bold: true,
  });
  addText(slide, (s.kicker || 'A THOUGHT').toUpperCase(), {
    x: px(510),
    y: px(92),
    w: px(260),
    h: px(22),
    align: 'center',
    fontFace: theme.pptx.body,
    fontSize: pt(10.5),
    color: hex(theme.colors.accent),
    charSpacing: 2.5,
  });
  addText(slide, text, {
    x: px(130),
    y: px(150),
    w: px(1020),
    h: px(360),
    align: 'center',
    valign: 'middle',
    fontFace: theme.pptx.display,
    fontSize: pt(fitDisplayTitle(text, 50)),
    color: hex(scheme.ink),
    lineSpacingMultiple: 1.2,
  });
  addRect(slide, 'rect', 608, 526, 64, 3, theme.colors.accent);
  addText(slide, s.quoteBy || '— 本次分享的核心主张', {
    x: px(160),
    y: px(548),
    w: px(960),
    h: px(40),
    align: 'center',
    fontFace: theme.pptx.body,
    fontSize: pt(13),
    color: hex(scheme.muted),
  });
  chrome(ctx, scheme);
}

function stats(ctx: Ctx, scheme: Scheme): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const metrics = (s.metrics?.length ? s.metrics : [
    { value: '3', label: '个关键指标', note: '写下口径' },
    { value: '90', label: '天完成验证', note: '写下口径' },
    { value: '1', label: '个核心结论', note: '写下口径' },
  ]).slice(0, 3);
  kicker(ctx, scheme);
  slideTitle(ctx, scheme, s.title, { w: 1000 });
  metrics.forEach((m, i) => {
    const x = 88 + i * 366;
    const isFirst = i === 0;
    addRect(slide, 'roundRect', x, 258, 340, 322, isFirst ? theme.colors.accent : theme.colors.surface, {
      rectRadius: 0.045,
    });
    addText(slide, `0${i + 1}`, {
      x: px(x + 28),
      y: px(282),
      w: px(60),
      h: px(20),
      fontFace: theme.pptx.body,
      fontSize: pt(9.5),
      color: hex(isFirst ? theme.colors.accentInk : theme.colors.muted),
      charSpacing: 1.5,
    });
    const valueSize = textWeight(m.value) > 5 ? 58 : 80;
    addText(slide, m.value, {
      x: px(x + 24),
      y: px(318),
      w: px(292),
      h: px(100),
      fontFace: theme.pptx.display,
      fontSize: pt(valueSize),
      bold: true,
      color: hex(isFirst ? theme.colors.accentInk : theme.colors.ink),
    });
    addText(slide, m.label, {
      x: px(x + 28),
      y: px(442),
      w: px(284),
      h: px(54),
      fontFace: theme.pptx.body,
      fontSize: pt(15),
      bold: true,
      color: hex(isFirst ? theme.colors.accentInk : theme.colors.ink),
      lineSpacingMultiple: 1.15,
    });
    if (m.note) {
      addText(slide, m.note, {
        x: px(x + 28),
        y: px(508),
        w: px(284),
        h: px(48),
        fontFace: theme.pptx.body,
        fontSize: pt(11),
        color: hex(isFirst ? mix(theme.colors.accentInk, theme.colors.accent, 0.4) : theme.colors.muted),
        lineSpacingMultiple: 1.15,
      });
    }
  });
  chrome(ctx, scheme);
}

function timeline(ctx: Ctx, scheme: Scheme): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const items = (s.milestones?.length
    ? s.milestones
    : [
        { when: '第 1 阶段', title: '开始', text: '完成标准' },
        { when: '第 2 阶段', title: '推进', text: '完成标准' },
        { when: '第 3 阶段', title: '复盘', text: '完成标准' },
      ]
  ).slice(0, 4);
  kicker(ctx, scheme);
  slideTitle(ctx, scheme, s.title, { w: 1000 });
  const colW = 1088 / items.length;
  addLine(slide, 96, 398, 1088, theme.colors.line, 1);
  items.forEach((m, i) => {
    const cx = 96 + colW * (i + 0.5);
    addText(slide, `0${i + 1}`, {
      x: px(cx - colW / 2),
      y: px(214),
      w: px(colW),
      h: px(90),
      align: 'center',
      fontFace: theme.pptx.display,
      fontSize: pt(72),
      color: hex(mix(theme.colors.ink, theme.colors.bg, 0.86)),
      bold: true,
    });
    addText(slide, m.when, {
      x: px(cx - colW / 2),
      y: px(318),
      w: px(colW),
      h: px(26),
      align: 'center',
      fontFace: theme.pptx.body,
      fontSize: pt(11),
      color: hex(theme.colors.accent),
      charSpacing: 1,
    });
    addRect(slide, 'ellipse', cx - 9, 389, 18, 18, theme.colors.accent);
    addText(slide, m.title, {
      x: px(cx - colW / 2 + 8),
      y: px(432),
      w: px(colW - 16),
      h: px(50),
      align: 'center',
      fontFace: theme.pptx.body,
      fontSize: pt(19),
      bold: true,
      color: hex(scheme.ink),
      lineSpacingMultiple: 1.1,
    });
    if (m.text) {
      addText(slide, m.text, {
        x: px(cx - colW / 2 + 8),
        y: px(486),
        w: px(colW - 16),
        h: px(70),
        align: 'center',
        fontFace: theme.pptx.body,
        fontSize: pt(12),
        color: hex(scheme.muted),
        lineSpacingMultiple: 1.2,
      });
    }
  });
  chrome(ctx, scheme);
}

function closing(ctx: Ctx): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const scheme = heroScheme(theme);
  slide.background = { color: hex(scheme.bg) };
  addRect(slide, 'ellipse', 860, 80, 400, 400, scheme.surface, {});
  slide.addShape('ellipse' as PptxGenJS.SHAPE_NAME, {
    x: px(760),
    y: px(220),
    w: px(440),
    h: px(440),
    fill: { color: hex(scheme.bg), transparency: 100 },
    line: { color: hex(scheme.ink), width: 1, transparency: 45 },
  });
  addText(slide, 'Q&A', {
    x: px(840),
    y: px(330),
    w: px(360),
    h: px(130),
    align: 'center',
    fontFace: theme.pptx.display,
    fontSize: pt(78),
    color: hex(mix(scheme.ink, scheme.bg, 0.7)),
    bold: true,
  });
  addText(slide, (s.kicker || 'THANK YOU').toUpperCase(), {
    x: px(88),
    y: px(120),
    w: px(500),
    h: px(24),
    fontFace: theme.pptx.body,
    fontSize: pt(11),
    color: hex(scheme.muted),
    charSpacing: 3,
  });
  addRect(slide, 'rect', 88, 216, 56, 4, scheme.accent);
  addText(slide, balanceTitle(s.title || '谢谢你的时间', 12), {
    x: px(84),
    y: px(250),
    w: px(760),
    h: px(170),
    fontFace: theme.pptx.display,
    fontSize: pt(fitDisplayTitle(s.title || '谢谢你的时间', 86)),
    bold: ['mono', 'noir'].includes(theme.id),
    color: hex(scheme.ink),
    lineSpacingMultiple: 0.98,
  });
  addText(slide, s.subtitle || '如果你也在思考同样的问题，欢迎会后继续聊。', {
    x: px(88),
    y: px(452),
    w: px(640),
    h: px(90),
    fontFace: theme.pptx.body,
    fontSize: pt(17),
    color: hex(scheme.muted),
    lineSpacingMultiple: 1.3,
  });
  if (s.bullets[0]) {
    addLine(slide, 88, 566, 60, scheme.ink, 1.5, 40);
    addText(slide, s.bullets[0], {
      x: px(88),
      y: px(584),
      w: px(560),
      h: px(32),
      fontFace: theme.pptx.body,
      fontSize: pt(12.5),
      color: hex(scheme.ink),
      charSpacing: 0.5,
    });
  }
  addText(slide, 'SLIDECRAFT · MADE WITH AI', {
    x: px(980),
    y: px(664),
    w: px(220),
    h: px(20),
    align: 'right',
    fontFace: theme.pptx.body,
    fontSize: pt(9),
    color: hex(scheme.muted),
    charSpacing: 1.5,
  });
}

function renderSlide(ctx: Ctx): void {
  const { slide, theme } = ctx;
  const s = ctx.slideData;
  const normal = normalScheme(theme);
  slide.background = { color: hex(theme.colors.bg) };
  switch (s.layout) {
    case 'cover':
      cover(ctx, normal);
      break;
    case 'agenda':
      agenda(ctx, normal);
      break;
    case 'section':
      section(ctx);
      break;
    case 'bullets':
      bullets(ctx, normal);
      break;
    case 'twoColumn':
      twoColumn(ctx, normal);
      break;
    case 'quote':
      quote(ctx, normal);
      break;
    case 'stats':
      stats(ctx, normal);
      break;
    case 'timeline':
      timeline(ctx, normal);
      break;
    case 'closing':
      closing(ctx);
      break;
    default:
      bullets(ctx, normal);
  }
  notes(ctx);
}

export async function buildPptx(deck: Deck, theme: Theme): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'SlideCraft';
  pptx.company = 'SlideCraft Studio';
  pptx.title = deck.title;
  pptx.subject = deck.subtitle || 'AI generated presentation';
  pptx.revision = '1';
  pptx.theme = {
    headFontFace: theme.pptx.display,
    bodyFontFace: theme.pptx.body,

  };

  deck.slides.forEach((s, i) => {
    const slide = pptx.addSlide();
    const ctx: Ctx = {
      pptx,
      slide,
      theme,
      deck,
      index: i,
      total: deck.slides.length,
      slideData: s,
    };
    renderSlide(ctx);
  });

  const out = await pptx.write({ outputType: 'nodebuffer' });
  if (Buffer.isBuffer(out)) return out;
  if (out instanceof Uint8Array) return Buffer.from(out);
  throw new Error('PPTX 生成失败');
}

export { W_IN, H_IN };
