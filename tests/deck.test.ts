import test from 'node:test';
import assert from 'node:assert/strict';
import type { Brief } from '../shared/types';
import { buildFallbackDeck, localAssist } from '../server/fallback';
import { balanceTitle, fitBulletSize, fitDisplayTitle, fitBodyTitle, normalizeDeck } from '../shared/layouts';
import { THEMES, getTheme } from '../shared/themes';
import { extractJson } from '../server/ai';
import { buildPptx } from '../server/pptx';

const baseBrief: Brief = {
  topic: 'AI 如何改变大学课堂',
  audience: '高校教师',
  purpose: '课程分享',
  slideCount: 12,
  tone: 'sharp',
  language: 'zh',
  themeId: 'paper',
};

test('fallback deck respects requested page count and story arc', () => {
  for (const n of [6, 8, 10, 12, 14, 16]) {
    const deck = buildFallbackDeck({ ...baseBrief, slideCount: n });
    assert.equal(deck.slides.length, n, `expected ${n} slides`);
    assert.equal(deck.slides[0].layout, 'cover');
    assert.equal(deck.slides[1].layout, 'agenda');
    assert.equal(deck.slides.at(-1)!.layout, 'closing');
    assert.ok(deck.slides.some((s) => s.layout === 'section'));
    assert.ok(deck.slides.every((s) => s.title.trim().length > 0));
    assert.ok(deck.slides.every((s) => s.id));
  }
});

test('fallback uses source material when provided', () => {
  const deck = buildFallbackDeck({
    ...baseBrief,
    sourceText:
      '高校课堂正在经历一次结构性的变化。学生获取信息的方式已经彻底改变。评价标准正在从记忆答案转向解决问题。教师需要重新设计学习体验。',
  });
  const joined = deck.slides.flatMap((s) => [s.title, ...s.bullets]).join(' ');
  assert.match(joined, /学生获取信息的方式|评价标准/);
});

test('normalizeDeck tolerates malformed model output', () => {
  const deck = normalizeDeck(
    {
      title: '测试',
      slides: [
        { layout: 'cover', title: '封面', bullets: 'nope', metrics: 'nope' },
        { layout: 'unknown', title: '', bullets: ['一', '二'] },
        null,
      ],
    },
    'noir',
  );
  assert.equal(deck.themeId, 'noir');
  assert.equal(deck.slides.length, 3);
  assert.equal(deck.slides[0].bullets.length, 0);
  assert.equal(deck.slides[1].layout, 'bullets');
  assert.ok(deck.slides[1].title.length > 0);
});

test('JSON extraction handles reasoning tags and code fences', () => {
  const raw = '```json\n<think>hidden</think>{"title":"ok","slides":[]}\n```';
  const parsed = extractJson(raw) as { title: string };
  assert.equal(parsed.title, 'ok');
});

test('balanced titles break at punctuation instead of orphaning characters', () => {
  assert.equal(balanceTitle('AI 如何改变大学课堂', 10), 'AI 如何改变大学课堂');
  assert.equal(balanceTitle('让协作更轻：2026 产品发布', 10), '让协作更轻：\n2026 产品发布');
  assert.equal(balanceTitle('一个值得被认真讲述的想法', 10), '一个值得被认真讲述的想法');
});

test('title fitting shrinks as text gets longer', () => {
  assert.ok(fitDisplayTitle('短标题', 76) >= fitDisplayTitle('这是一个明显更长一些的演示标题', 76));
  assert.ok(fitBodyTitle('短标题', 54) >= fitBodyTitle('这是一个明显更长一些的页面标题内容', 54));
  assert.ok(fitBulletSize(['一', '二', '三']) > fitBulletSize(['一', '二', '三', '四', '五']));
});

test('local assist returns useful patches', () => {
  const slide = buildFallbackDeck(baseBrief).slides[3];
  const polished = localAssist(slide, 'polish');
  assert.ok(Array.isArray(polished.bullets));
  const note = localAssist(slide, 'note');
  assert.ok((note.note || '').length > 10);
});

test('every theme exports a valid non-trivial PPTX', async () => {
  const deck = buildFallbackDeck(baseBrief);
  for (const theme of THEMES) {
    const themeDeck = { ...deck, themeId: theme.id };
    const buf = await buildPptx(themeDeck, getTheme(theme.id));
    assert.ok(buf.length > 20_000, `${theme.id} pptx too small`);
    assert.equal(buf.subarray(0, 2).toString(), 'PK');
  }
});
