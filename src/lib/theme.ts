import type { Theme } from '../../shared/types';

export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const to = (v: number) => Math.round(v).toString(16).padStart(2, '0');
  return `#${to(ca.r + (cb.r - ca.r) * t)}${to(ca.g + (cb.g - ca.g) * t)}${to(ca.b + (cb.b - ca.b) * t)}`;
}

function hexToRgb(c: string) {
  const s = c.replace('#', '');
  return {
    r: parseInt(s.slice(0, 2), 16) || 0,
    g: parseInt(s.slice(2, 4), 16) || 0,
    b: parseInt(s.slice(4, 6), 16) || 0,
  };
}

export interface SlideScheme {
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

export function normalScheme(theme: Theme): SlideScheme {
  return theme.colors;
}

export function heroScheme(theme: Theme): SlideScheme {
  const c = theme.colors;
  if (theme.hero === 'dark') {
    return {
      bg: c.ink,
      ink: c.bg,
      muted: mix(c.bg, c.ink, 0.42),
      accent: c.bg,
      accentInk: c.ink,
      surface: mix(c.bg, c.ink, 0.86),
      surface2: mix(c.bg, c.ink, 0.78),
      line: mix(c.bg, c.ink, 0.65),
      glow: c.glow,
    };
  }
  if (theme.hero === 'accent') {
    return {
      bg: c.accent,
      ink: c.accentInk,
      muted: mix(c.accentInk, c.accent, 0.4),
      accent: c.accentInk,
      accentInk: c.accent,
      surface: mix(c.accentInk, c.accent, 0.86),
      surface2: mix(c.accentInk, c.accent, 0.76),
      line: mix(c.accentInk, c.accent, 0.62),
      glow: c.accentInk,
    };
  }
  return normalScheme(theme);
}

export function schemeVars(s: SlideScheme): Record<string, string> {
  return {
    '--bg': s.bg,
    '--ink': s.ink,
    '--muted': s.muted,
    '--accent': s.accent,
    '--accent-ink': s.accentInk,
    '--surface': s.surface,
    '--surface-2': s.surface2,
    '--line': s.line,
    '--glow': s.glow,
  };
}
