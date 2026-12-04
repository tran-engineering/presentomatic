// Built-in themes: colors only, no fonts or layout. Each palette sets every
// theme variable, picks light or dark Markdown/Mermaid styling (`base`), and
// lazily imports a matching highlight.js code style. Palette sources and
// licenses are listed in the README ("Theme credits").
//
// The names here must match THEME_NAMES in src/util/frontMatter.js, and the
// `default` values must match src/styles/colors.scss (both checked by tests).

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
export type ThemeBase = 'light' | 'dark';

export interface Palette {
  /** Selects the light or dark Markdown styles and Mermaid theme. */
  base: ThemeBase;
  vars: Record<ThemeVariable, string>;
  /** Loads the highlight.js code style for this theme. */
  codeStyle: () => Promise<unknown>;
}

export const PALETTES: Record<string, Palette> = {
  // The original Presentomatic look. Kept exactly as before this theme system.
  default: {
    base: 'light',
    vars: {
      'title-slide-bg': '#1e5a96',
      'title-slide-fg': 'white',
      'title-slide-link': '#ccf',
      'normal-slide-bg': 'white',
      'normal-slide-fg': '#1e5a96',
      'normal-slide-link': '#0969da',
      'code-bg': '#333',
      'code-fg': '#999',
      'nav-border': 'black',
      'nav-selected': 'red'
    },
    codeStyle: () => import('highlight.js/scss/github-dark.scss')
  },

  // GitHub "dark dimmed" (Primer).
  dark: {
    base: 'dark',
    vars: {
      'title-slide-bg': '#143d79',
      'title-slide-fg': '#cdd9e5',
      'title-slide-link': '#96d0ff',
      'normal-slide-bg': '#22272e',
      'normal-slide-fg': '#adbac7',
      'normal-slide-link': '#539bf5',
      'code-bg': '#2d333b',
      'code-fg': '#adbac7',
      'nav-border': '#444c56',
      'nav-selected': '#e5534b'
    },
    codeStyle: () => import('highlight.js/styles/github-dark-dimmed.css')
  },

  'solarized-light': {
    base: 'light',
    vars: {
      'title-slide-bg': '#073642',
      'title-slide-fg': '#fdf6e3',
      'title-slide-link': '#93a1a1',
      'normal-slide-bg': '#fdf6e3',
      'normal-slide-fg': '#586e75',
      // Solarized blue (#268bd2) darkened: no Solarized accent reaches 4.5:1 on base3.
      'normal-slide-link': '#1f6fa9',
      'code-bg': '#eee8d5',
      'code-fg': '#073642',
      'nav-border': '#93a1a1',
      'nav-selected': '#dc322f'
    },
    codeStyle: () => import('highlight.js/styles/base16/solarized-light.css')
  },

  'solarized-dark': {
    base: 'dark',
    vars: {
      'title-slide-bg': '#073642',
      'title-slide-fg': '#fdf6e3',
      'title-slide-link': '#93a1a1',
      'normal-slide-bg': '#002b36',
      'normal-slide-fg': '#93a1a1',
      'normal-slide-link': '#2aa198',
      'code-bg': '#073642',
      'code-fg': '#93a1a1',
      'nav-border': '#586e75',
      'nav-selected': '#dc322f'
    },
    codeStyle: () => import('highlight.js/styles/base16/solarized-dark.css')
  },

  nord: {
    base: 'dark',
    vars: {
      'title-slide-bg': '#3b4252',
      'title-slide-fg': '#eceff4',
      'title-slide-link': '#88c0d0',
      'normal-slide-bg': '#2e3440',
      'normal-slide-fg': '#d8dee9',
      'normal-slide-link': '#88c0d0',
      'code-bg': '#3b4252',
      'code-fg': '#d8dee9',
      'nav-border': '#4c566a',
      'nav-selected': '#bf616a'
    },
    codeStyle: () => import('highlight.js/styles/nord.css')
  },

  dracula: {
    base: 'dark',
    vars: {
      'title-slide-bg': '#44475a',
      'title-slide-fg': '#f8f8f2',
      'title-slide-link': '#8be9fd',
      'normal-slide-bg': '#282a36',
      'normal-slide-fg': '#f8f8f2',
      'normal-slide-link': '#bd93f9',
      'code-bg': '#21222c',
      'code-fg': '#f8f8f2',
      'nav-border': '#6272a4',
      'nav-selected': '#ff79c6'
    },
    codeStyle: () => import('highlight.js/styles/base16/dracula.css')
  },

  'gruvbox-light': {
    base: 'light',
    vars: {
      'title-slide-bg': '#282828',
      'title-slide-fg': '#fbf1c7',
      'title-slide-link': '#fabd2f',
      'normal-slide-bg': '#fbf1c7',
      'normal-slide-fg': '#3c3836',
      'normal-slide-link': '#076678',
      'code-bg': '#ebdbb2',
      'code-fg': '#3c3836',
      'nav-border': '#928374',
      'nav-selected': '#9d0006'
    },
    codeStyle: () => import('highlight.js/styles/base16/gruvbox-light-medium.css')
  },

  'gruvbox-dark': {
    base: 'dark',
    vars: {
      'title-slide-bg': '#3c3836',
      'title-slide-fg': '#fbf1c7',
      'title-slide-link': '#fabd2f',
      'normal-slide-bg': '#282828',
      'normal-slide-fg': '#ebdbb2',
      'normal-slide-link': '#83a598',
      'code-bg': '#32302f',
      'code-fg': '#ebdbb2',
      'nav-border': '#665c54',
      'nav-selected': '#fb4934'
    },
    codeStyle: () => import('highlight.js/styles/base16/gruvbox-dark-medium.css')
  },

  'tokyo-night': {
    base: 'dark',
    vars: {
      'title-slide-bg': '#24283b',
      'title-slide-fg': '#c0caf5',
      'title-slide-link': '#7dcfff',
      'normal-slide-bg': '#1a1b26',
      'normal-slide-fg': '#c0caf5',
      'normal-slide-link': '#7aa2f7',
      'code-bg': '#16161e',
      'code-fg': '#a9b1d6',
      'nav-border': '#414868',
      'nav-selected': '#f7768e'
    },
    codeStyle: () => import('highlight.js/styles/tokyo-night-dark.css')
  },

  'rose-pine': {
    base: 'dark',
    vars: {
      'title-slide-bg': '#26233a',
      'title-slide-fg': '#e0def4',
      'title-slide-link': '#ebbcba',
      'normal-slide-bg': '#191724',
      'normal-slide-fg': '#e0def4',
      'normal-slide-link': '#c4a7e7',
      'code-bg': '#1f1d2e',
      'code-fg': '#e0def4',
      'nav-border': '#403d52',
      'nav-selected': '#eb6f92'
    },
    codeStyle: () => import('highlight.js/styles/rose-pine.css')
  },

  'rose-pine-dawn': {
    base: 'light',
    vars: {
      'title-slide-bg': '#286983',
      'title-slide-fg': '#faf4ed',
      'title-slide-link': '#f2e9e1',
      'normal-slide-bg': '#faf4ed',
      'normal-slide-fg': '#575279',
      'normal-slide-link': '#286983',
      'code-bg': '#f2e9e1',
      'code-fg': '#575279',
      'nav-border': '#9893a5',
      'nav-selected': '#b4637a'
    },
    codeStyle: () => import('highlight.js/styles/rose-pine-dawn.css')
  },

  'catppuccin-mocha': {
    base: 'dark',
    vars: {
      'title-slide-bg': '#313244',
      'title-slide-fg': '#cdd6f4',
      'title-slide-link': '#89b4fa',
      'normal-slide-bg': '#1e1e2e',
      'normal-slide-fg': '#cdd6f4',
      'normal-slide-link': '#89b4fa',
      'code-bg': '#181825',
      'code-fg': '#cdd6f4',
      'nav-border': '#45475a',
      'nav-selected': '#f38ba8'
    },
    codeStyle: () => import('@catppuccin/highlightjs/css/catppuccin-mocha.css')
  }
};

/** CSS that applies a palette's variables with zero specificity, so user `:root` CSS wins. */
export function paletteCss(palette: Palette): string {
  const declarations = THEME_VARIABLES.map((name) => `  --${name}: ${palette.vars[name]};`);
  return `:where(:root) {\n${declarations.join('\n')}\n}\n`;
}

export interface MermaidThemeConfig {
  theme: 'base';
  themeVariables: Record<string, string | boolean>;
}

/**
 * Mermaid settings that draw diagrams in a palette's colors, or `null` for
 * `default`, which keeps Mermaid's own per-diagram themes (the original look).
 */
export function mermaidThemeConfig(palette: Palette): MermaidThemeConfig | null {
  if (palette === PALETTES.default) return null;
  const v = palette.vars;
  return {
    theme: 'base',
    themeVariables: {
      darkMode: palette.base === 'dark',
      background: v['normal-slide-bg'],
      primaryColor: v['code-bg'],
      primaryTextColor: v['normal-slide-fg'],
      primaryBorderColor: v['normal-slide-link'],
      secondaryColor: v['title-slide-bg'],
      tertiaryColor: v['normal-slide-bg'],
      lineColor: v['normal-slide-fg'],
      edgeLabelBackground: v['normal-slide-bg'],
      textColor: v['normal-slide-fg']
    }
  };
}
