export type SlideLayout =
  | 'cover'
  | 'agenda'
  | 'section'
  | 'bullets'
  | 'twoColumn'
  | 'quote'
  | 'stats'
  | 'timeline'
  | 'closing';

export type ToneId = 'confident' | 'warm' | 'sharp' | 'academic' | 'inspiring';

export type Language = 'zh' | 'en';

export type ProviderId = 'demo' | 'openai' | 'ollama';

export interface Metric {
  value: string;
  label: string;
  note?: string;
}

export interface Milestone {
  when: string;
  title: string;
  text?: string;
}

export interface Slide {
  id: string;
  layout: SlideLayout;
  title: string;
  subtitle?: string;
  kicker?: string;
  bullets: string[];
  note?: string;
  metrics?: Metric[];
  quote?: string;
  quoteBy?: string;
  milestones?: Milestone[];
  variant?: number;
}

export interface Deck {
  title: string;
  subtitle?: string;
  themeId: string;
  slides: Slide[];
}

export interface Brief {
  topic: string;
  audience: string;
  purpose: string;
  slideCount: number;
  tone: ToneId;
  language: Language;
  themeId: string;
  sourceText?: string;
  extra?: string;
}

export interface Project {
  id: string;
  title: string;
  brief: Brief;
  deck: Deck;
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'ready';
  engine?: 'demo' | 'openai' | 'ollama';
}

export interface ProjectSummary {
  id: string;
  title: string;
  topic: string;
  themeId: string;
  slideCount: number;
  updatedAt: string;
  createdAt: string;
  status: 'draft' | 'ready';
  cover?: {
    title: string;
    subtitle?: string;
    kicker?: string;
  };
}

export interface PublicSettings {
  provider: ProviderId;
  baseUrl: string;
  model: string;
  hasKey: boolean;
  updatedAt: string | null;
}

export interface ThemeColors {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  surface: string;
  surface2: string;
  line: string;
  glow: string;
}

export interface Theme {
  id: string;
  name: string;
  en: string;
  mood: string;
  dark: boolean;
  hero: 'accent' | 'dark' | 'bg';
  colors: ThemeColors;
  fonts: {
    display: string;
    body: string;
  };
  pptx: {
    display: string;
    body: string;
  };
}

export interface GenerationStage {
  key: 'understand' | 'narrative' | 'copy' | 'design';
  label: string;
  detail: string;
  progress: number;
}

export interface AssistRequest {
  projectId: string;
  slideId: string;
  action: 'polish' | 'expand' | 'shorten' | 'note';
}
