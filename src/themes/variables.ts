// The CSS custom properties every theme sets (see the theme files in this folder),
// and the mapping from them to Mermaid's diagram colors.

export const THEME_VARIABLES = [
  'title-slide-bg',
  'title-slide-fg',
  'title-slide-link',
  'normal-slide-bg',
  'normal-slide-fg',
  'normal-slide-link',
  'code-bg',
  'code-fg',
  'nav-border',
  'nav-selected'
] as const;

export type ThemeVariable = (typeof THEME_VARIABLES)[number];

export interface MermaidThemeConfig {
  theme: 'base';
  themeVariables: Record<string, string | boolean>;
}

/** Reads a CSS custom property's value by name (without the leading `--`). */
export type ReadThemeVariable = (name: string) => string;

/** Reads the theme variables currently in effect on the document, including user overrides. */
export function computedThemeVariables(
  element: Element = document.documentElement
): ReadThemeVariable {
  const style = getComputedStyle(element);
  return (name) => style.getPropertyValue(`--${name}`).trim();
}

/**
 * Mermaid settings that draw diagrams in the theme's colors, or `null` when the theme
 * sets `--pm-mermaid: native` (`default`), which keeps Mermaid's own per-diagram themes.
 * Colors are read from the variables in effect, so a presentation's own `:root`
 * overrides apply to diagrams too.
 */
export function mermaidThemeConfig(readVar: ReadThemeVariable): MermaidThemeConfig | null {
  if (readVar('pm-mermaid') === 'native') return null;
  const v = (name: ThemeVariable) => readVar(name);
  return {
    theme: 'base',
    themeVariables: {
      darkMode: readVar('pm-base') === 'dark',
      background: v('normal-slide-bg'),
      primaryColor: v('code-bg'),
      primaryTextColor: v('normal-slide-fg'),
      primaryBorderColor: v('normal-slide-link'),
      secondaryColor: v('title-slide-bg'),
      tertiaryColor: v('normal-slide-bg'),
      lineColor: v('normal-slide-fg'),
      edgeLabelBackground: v('normal-slide-bg'),
      textColor: v('normal-slide-fg')
    }
  };
}
