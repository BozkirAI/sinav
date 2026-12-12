import type { ThemeId } from '../domain/types';

export interface ThemeMeta {
  id: ThemeId;
  label: string;
  swatch: string;
  metaColor: string;
  scheme: 'light' | 'dark';
}

export const THEMES: ThemeMeta[] = [
  { id: 'pure-white', label: 'Saf Beyaz', swatch: '#ffffff', metaColor: '#ffffff', scheme: 'light' },
  { id: 'pure-black', label: 'Saf Siyah OLED', swatch: '#000000', metaColor: '#000000', scheme: 'dark' },
  { id: 'warm-paper', label: 'Sıcak Kâğıt', swatch: '#f3ead9', metaColor: '#f8f4ec', scheme: 'light' },
  { id: 'slate-ink', label: 'Arduvaz', swatch: '#1a222c', metaColor: '#161b22', scheme: 'dark' },
  { id: 'chalkboard', label: 'Kara Tahta', swatch: '#14241c', metaColor: '#13201a', scheme: 'dark' },
  { id: 'high-contrast', label: 'Yüksek Kontrast', swatch: '#e5e5e5', metaColor: '#ffffff', scheme: 'light' },
];

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
