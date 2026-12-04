import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { THEME_NAMES } from '../util/frontMatter.js';
import {
  PALETTES,
  THEME_VARIABLES,
  mermaidThemeConfig,
  paletteCss,
  type ThemeVariable
} from './palettes';
import { applyTheme } from './applyTheme';

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('palettes', () => {
  it('has exactly the theme names that front matter accepts', () => {
    expect(Object.keys(PALETTES)).toEqual([...THEME_NAMES]);
  });

  it.each(Object.entries(PALETTES))('%s defines every theme variable', (_name, palette) => {
    expect(Object.keys(palette.vars).sort()).toEqual([...THEME_VARIABLES].sort());
    for (const value of Object.values(palette.vars)) {
      expect(value).toMatch(/\S/);
    }
  });

  it('keeps the default palette in sync with the fallback values in colors.scss', () => {
    const colorsScss = readFileSync(resolve(__dirname, '../styles/colors.scss'), 'utf-8');
    const fallback = Object.fromEntries(
      [...colorsScss.matchAll(/^\s+--([\w-]+):\s*([^;]+);/gm)].map(([, name, value]) => [
        name,
        value.trim()
      ])
    );
    expect(fallback).toEqual(PALETTES.default.vars);
  });

  // `default` is exempt: it must keep the original colors (its #999-on-#333
  // code text is 4.43:1).
  const contrastPairs: [label: string, background: ThemeVariable, text: ThemeVariable][] = [
    ['title text', 'title-slide-bg', 'title-slide-fg'],
    ['title links', 'title-slide-bg', 'title-slide-link'],
    ['content text', 'normal-slide-bg', 'normal-slide-fg'],
    ['content links', 'normal-slide-bg', 'normal-slide-link'],
    ['code text', 'code-bg', 'code-fg']
  ];
  const builtIn = Object.entries(PALETTES).filter(([name]) => name !== 'default');

  describe.each(builtIn)('%s', (_name, palette) => {
    it('uses 6-digit hex colors', () => {
      for (const value of Object.values(palette.vars)) {
        expect(value).toMatch(/^#[0-9a-f]{6}$/);
      }
    });

    it.each(contrastPairs)('%s reach WCAG AA contrast (4.5:1)', (_label, background, text) => {
      expect(contrastRatio(palette.vars[background], palette.vars[text])).toBeGreaterThanOrEqual(
        4.5
      );
    });
  });

  it('renders a palette as zero-specificity CSS', () => {
    const css = paletteCss(PALETTES.nord);
    expect(css.startsWith(':where(:root) {')).toBe(true);
    expect(css).toContain('  --title-slide-bg: #3b4252;');
    expect(css.match(/--[\w-]+:/g)).toHaveLength(THEME_VARIABLES.length);
  });
});

describe('mermaidThemeConfig', () => {
  it("returns null for default, keeping Mermaid's own diagram themes", () => {
    expect(mermaidThemeConfig(PALETTES.default)).toBeNull();
  });

  it.each(Object.entries(PALETTES).filter(([name]) => name !== 'default'))(
    "draws %s diagrams in the palette's colors",
    (_name, palette) => {
      const config = mermaidThemeConfig(palette);
      expect(config?.theme).toBe('base');
      expect(config?.themeVariables).toMatchObject({
        darkMode: palette.base === 'dark',
        background: palette.vars['normal-slide-bg'],
        primaryTextColor: palette.vars['normal-slide-fg'],
        lineColor: palette.vars['normal-slide-fg']
      });
    }
  );
});

describe('applyTheme', () => {
  afterEach(() => {
    document.getElementById('presentomatic-theme')?.remove();
    delete document.documentElement.dataset.theme;
  });

  it('injects the palette variables and marks the document', async () => {
    const palette = await applyTheme('dracula');
    expect(palette).toBe(PALETTES.dracula);
    expect(document.getElementById('presentomatic-theme')?.textContent).toBe(
      paletteCss(PALETTES.dracula)
    );
    expect(document.documentElement.dataset.theme).toBe('dracula');
  });

  it('reuses one style element', async () => {
    await applyTheme('nord');
    await applyTheme('gruvbox-light');
    const styles = document.querySelectorAll('#presentomatic-theme');
    expect(styles).toHaveLength(1);
    expect(styles[0].textContent).toBe(paletteCss(PALETTES['gruvbox-light']));
  });

  it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])(
    'falls back to default for the Object.prototype name %s',
    async (name) => {
      expect(await applyTheme(name)).toBe(PALETTES.default);
      expect(document.documentElement.dataset.theme).toBe('default');
    }
  );

  it('falls back to the default palette for an unknown name', async () => {
    expect(await applyTheme('neon')).toBe(PALETTES.default);
    expect(document.documentElement.dataset.theme).toBe('default');
  });
});
