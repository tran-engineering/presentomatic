// Checks every built-in theme file in this folder, so a contributor adding a theme
// gets a clear failure for anything missing. Theme files are read from disk: Vitest
// doesn't compile CSS, so the `?inline` imports in index.ts are empty strings here.
import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { THEME_NAMES, loadThemeCss } from './index';
import { THEME_VARIABLES, type ThemeVariable } from './variables';
import { applyTheme } from './applyTheme';

const themesDir = __dirname;
const readme = readFileSync(resolve(themesDir, '../../README.md'), 'utf-8');

const themeFiles = readdirSync(themesDir)
  .filter((file) => file.endsWith('.scss') && !file.startsWith('_'))
  .map((file) => file.slice(0, -'.scss'.length));

/** `--name: value;` declarations in a theme file and the local partials it `@use`s. */
function themeVariables(source: string): Record<string, string> {
  const partials = [...source.matchAll(/^@use '([\w-]+)';/gm)]
    .map(([, name]) => resolve(themesDir, `_${name}.scss`))
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path, 'utf-8'));
  return Object.fromEntries(
    [source, ...partials].flatMap((css) =>
      [...css.matchAll(/^\s+--([\w-]+):\s*([^;]+);/gm)].map(([, name, value]) => [
        name,
        value.trim()
      ])
    )
  );
}

function themeBase(source: string): string | undefined {
  return source.match(/^@use 'base-(light|dark)';/m)?.[1];
}

/** Rows of the README's "### Themes" table: theme name -> Base column. */
function readmeThemeRows(): Record<string, string> {
  const section = readme.split(/^### Themes$/m)[1]?.split(/^### /m)[0] ?? '';
  return Object.fromEntries(
    [...section.matchAll(/^\| `([\w-]+)`\s*\|\s*(\w+)\s*\|/gm)].map(([, name, base]) => [
      name,
      base
    ])
  );
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('theme discovery', () => {
  it('finds every theme file, default first, then alphabetically', () => {
    const others = themeFiles.filter((name) => name !== 'default').sort();
    expect(THEME_NAMES).toEqual(['default', ...others]);
  });
});

describe.each(themeFiles)('theme %s', (name) => {
  const source = readFileSync(resolve(themesDir, `${name}.scss`), 'utf-8');
  const vars = themeVariables(source);

  it('has a lowercase kebab-case file name', () => {
    expect(name, `rename src/themes/${name}.scss`).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("uses either the 'base-light' or the 'base-dark' partial", () => {
    expect(
      themeBase(source),
      `add @use 'base-light'; or @use 'base-dark'; to ${name}.scss`
    ).toBeDefined();
  });

  it.each([...THEME_VARIABLES])('sets --%s', (variable) => {
    expect(vars[variable], `set --${variable} in ${name}.scss`).toMatch(/\S/);
  });

  it('has a row in the README themes table with the matching base', () => {
    const base = readmeThemeRows()[name];
    expect(base, `add a "| \`${name}\` | ... |" row to the README's Themes table`).toBeDefined();
    expect(base, `the README's Base column for ${name}`).toBe(themeBase(source));
  });
});

// `default` is exempt: it must keep the original colors (its #999-on-#333 code
// text is 4.43:1).
const contrastPairs: [label: string, background: ThemeVariable, text: ThemeVariable][] = [
  ['title text', 'title-slide-bg', 'title-slide-fg'],
  ['title links', 'title-slide-bg', 'title-slide-link'],
  ['content text', 'normal-slide-bg', 'normal-slide-fg'],
  ['content links', 'normal-slide-bg', 'normal-slide-link'],
  ['code text', 'code-bg', 'code-fg']
];

describe.each(themeFiles.filter((name) => name !== 'default'))('theme %s colors', (name) => {
  const vars = themeVariables(readFileSync(resolve(themesDir, `${name}.scss`), 'utf-8'));

  it.each([...THEME_VARIABLES])('--%s is a 6-digit hex color', (variable) => {
    expect(vars[variable]).toMatch(/^#[0-9a-f]{6}$/);
  });

  it.each(contrastPairs)('%s reach WCAG AA contrast (4.5:1)', (_label, background, text) => {
    expect(contrastRatio(vars[background], vars[text])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('applyTheme', () => {
  afterEach(() => {
    document.getElementById('presentomatic-theme')?.remove();
    delete document.documentElement.dataset.theme;
  });

  it("injects the theme's stylesheet and marks the document", async () => {
    expect(await applyTheme('dracula')).toBe('dracula');
    expect(document.getElementById('presentomatic-theme')?.textContent).toBe(
      await loadThemeCss('dracula')
    );
    expect(document.documentElement.dataset.theme).toBe('dracula');
  });

  it('reuses one style element', async () => {
    await applyTheme('nord');
    await applyTheme('gruvbox-light');
    expect(document.querySelectorAll('#presentomatic-theme')).toHaveLength(1);
    expect(document.documentElement.dataset.theme).toBe('gruvbox-light');
  });

  it.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])(
    'falls back to default for the Object.prototype name %s',
    async (name) => {
      expect(await applyTheme(name)).toBe('default');
      expect(document.documentElement.dataset.theme).toBe('default');
    }
  );

  it('falls back to the default theme for an unknown name', async () => {
    expect(await applyTheme('neon')).toBe('default');
    expect(document.documentElement.dataset.theme).toBe('default');
  });
});
