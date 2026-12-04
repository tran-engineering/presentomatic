import { PALETTES, paletteCss, type Palette, type ThemeBase } from './palettes';

const STYLE_ELEMENT_ID = 'presentomatic-theme';

const markdownStyles: Record<ThemeBase, () => Promise<unknown>> = {
  light: () => import('github-markdown-css/github-markdown-light.css'),
  dark: () => import('github-markdown-css/github-markdown-dark.css')
};

/**
 * Applies a built-in theme: loads its Markdown and code styles and sets its
 * color variables. Resolves once everything is applied, so callers can wait
 * before showing slides. Unknown names fall back to `default` (front-matter
 * parsing has already warned about them).
 */
export async function applyTheme(name: string): Promise<Palette> {
  // Own properties only: names like "constructor" exist on Object.prototype.
  const themeName = Object.hasOwn(PALETTES, name) ? name : 'default';
  const palette = PALETTES[themeName];

  await Promise.all([markdownStyles[palette.base](), palette.codeStyle()]);

  let style = document.getElementById(STYLE_ELEMENT_ID);
  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ELEMENT_ID;
    document.head.appendChild(style);
  }
  style.textContent = paletteCss(palette);
  document.documentElement.dataset.theme = themeName;

  return palette;
}
