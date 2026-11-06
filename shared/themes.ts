import type { Theme } from './types';

const SERIF = '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", Georgia, serif';
const SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif';
const GROTESK = '"Avenir Next", "PingFang SC", "Helvetica Neue", Arial, sans-serif';
const MONO = '"SF Mono", "JetBrains Mono", Menlo, monospace';

export const THEMES: Theme[] = [
  {
    id: 'paper',
    name: '暖白',
    en: 'Editorial Paper',
    mood: '像一本好杂志，克制、松弛、有呼吸感',
    dark: false,
    hero: 'accent',
    colors: {
      bg: '#F4EFE6',
      ink: '#1B1712',
      muted: '#6F675B',
      accent: '#E4552D',
      accentInk: '#FFF7F1',
      surface: '#EAE1D3',
      surface2: '#DFD4C2',
      line: '#D5C9B6',
      glow: '#F7C9A8',
    },
    fonts: { display: SERIF, body: SANS },
    pptx: { display: 'Songti SC', body: 'Arial Unicode MS' },
  },
  {
    id: 'noir',
    name: '墨黑',
    en: 'Studio Noir',
    mood: '深色画布，荧光点缀，适合发布与创意提案',
    dark: true,
    hero: 'accent',
    colors: {
      bg: '#0E0F12',
      ink: '#F5F2EA',
      muted: '#98948A',
      accent: '#D8FF4F',
      accentInk: '#0C0D0B',
      surface: '#181A1F',
      surface2: '#22252B',
      line: '#2C2F36',
      glow: '#38400F',
    },
    fonts: { display: GROTESK, body: SANS },
    pptx: { display: 'Heiti SC', body: 'Arial Unicode MS' },
  },
  {
    id: 'ocean',
    name: '海雾',
    en: 'Deep Ocean',
    mood: '冷静的深青与薄荷绿，适合数据与战略表达',
    dark: true,
    hero: 'accent',
    colors: {
      bg: '#0A1E27',
      ink: '#EAF7F4',
      muted: '#8CAEB1',
      accent: '#61E8CF',
      accentInk: '#04211C',
      surface: '#112E39',
      surface2: '#183B47',
      line: '#214752',
      glow: '#0F5151',
    },
    fonts: { display: SANS, body: SANS },
    pptx: { display: 'Heiti SC', body: 'Arial Unicode MS' },
  },
  {
    id: 'forest',
    name: '松林',
    en: 'Pine Forest',
    mood: '沉静的墨绿与嫩芽色，自然、笃定、耐看',
    dark: true,
    hero: 'accent',
    colors: {
      bg: '#0F211A',
      ink: '#EFF6EA',
      muted: '#94AC9D',
      accent: '#C9F16D',
      accentInk: '#12230F',
      surface: '#163026',
      surface2: '#1E3D30',
      line: '#284A3A',
      glow: '#3A4F16',
    },
    fonts: { display: SANS, body: SANS },
    pptx: { display: 'Heiti SC', body: 'Arial Unicode MS' },
  },
  {
    id: 'sunset',
    name: '落日',
    en: 'Cinematic Sunset',
    mood: '酒红与橘调的电影感，适合品牌与故事型分享',
    dark: true,
    hero: 'accent',
    colors: {
      bg: '#190E19',
      ink: '#FFF2E8',
      muted: '#C4A3B0',
      accent: '#FF7A4D',
      accentInk: '#2B0B03',
      surface: '#281726',
      surface2: '#372036',
      line: '#43283F',
      glow: '#6B2B1B',
    },
    fonts: { display: SERIF, body: SANS },
    pptx: { display: 'Songti SC', body: 'Arial Unicode MS' },
  },
  {
    id: 'royal',
    name: '靛蓝',
    en: 'Royal Indigo',
    mood: '学院派的靛蓝与米白，正式但不沉闷',
    dark: false,
    hero: 'accent',
    colors: {
      bg: '#F2F2F8',
      ink: '#141830',
      muted: '#5C6284',
      accent: '#3B4EE8',
      accentInk: '#FFFFFF',
      surface: '#E6E7F4',
      surface2: '#DADCF0',
      line: '#CFD2E8',
      glow: '#B9C2FF',
    },
    fonts: { display: SANS, body: SANS },
    pptx: { display: 'Heiti SC', body: 'Arial Unicode MS' },
  },
  {
    id: 'clay',
    name: '陶土',
    en: 'Warm Clay',
    mood: '柔和的陶土粉与赭石，适合教育、人文与生活方式',
    dark: false,
    hero: 'accent',
    colors: {
      bg: '#F7EDE7',
      ink: '#2B1B16',
      muted: '#80655C',
      accent: '#B4552D',
      accentInk: '#FFF6F0',
      surface: '#EFDDD2',
      surface2: '#E6CDBF',
      line: '#DFC6B8',
      glow: '#F0BFA4',
    },
    fonts: { display: SERIF, body: SANS },
    pptx: { display: 'Songti SC', body: 'Arial Unicode MS' },
  },
  {
    id: 'mono',
    name: '黑白',
    en: 'Pure Mono',
    mood: '没有多余颜色，只留下观点与秩序',
    dark: false,
    hero: 'dark',
    colors: {
      bg: '#FFFFFF',
      ink: '#101010',
      muted: '#6D6D6D',
      accent: '#101010',
      accentInk: '#FFFFFF',
      surface: '#F3F3F1',
      surface2: '#E8E8E5',
      line: '#DEDEDA',
      glow: '#D7D7D1',
    },
    fonts: { display: GROTESK, body: SANS },
    pptx: { display: 'Heiti SC', body: 'Arial Unicode MS' },
  },
];

export const DEFAULT_THEME_ID = 'paper';

export function getTheme(id: string | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export const TONES = [
  { id: 'confident', name: '笃定有力', hint: '短句、结论先行' },
  { id: 'warm', name: '温暖真诚', hint: '像面对面聊天' },
  { id: 'sharp', name: '锐利直接', hint: '敢于给出判断' },
  { id: 'academic', name: '理性严谨', hint: '逻辑与证据优先' },
  { id: 'inspiring', name: '鼓舞人心', hint: '有画面感与号召力' },
] as const;

export const PURPOSES = [
  '工作汇报',
  '产品发布',
  '融资路演',
  '课程分享',
  '方案提案',
  '个人分享',
] as const;

export const LAYOUT_META = [
  { id: 'cover', name: '封面', hint: '开场第一印象' },
  { id: 'agenda', name: '目录', hint: '预告整场结构' },
  { id: 'section', name: '章节页', hint: '切换叙事段落' },
  { id: 'bullets', name: '要点', hint: '3–5 个关键信息' },
  { id: 'twoColumn', name: '双栏', hint: '观点 + 论据' },
  { id: 'quote', name: '金句', hint: '放慢节奏的一句话' },
  { id: 'stats', name: '数据', hint: '三个关键指标' },
  { id: 'timeline', name: '时间线', hint: '阶段与节奏' },
  { id: 'closing', name: '结尾', hint: '收束与行动号召' },
] as const;

export const LAYOUT_IDS = LAYOUT_META.map((l) => l.id);

export const FONT_LATIN_SERIF = MONO; // reserved for fine print
