# Design

## Context

- `src/themes/palettes.ts` holds 12 palettes. Each has `base` (light/dark), `vars` (10 colors), and `codeStyle` (a lazy highlight.js import). `paletteCss()` turns `vars` into a `:where(:root)` block. `mermaidThemeConfig()` maps `vars` to Mermaid `themeVariables` (`null` for `default`, which keeps Mermaid's own themes).
- `src/themes/applyTheme.ts` lazily imports the light/dark `github-markdown-css` file and the code style (Vite appends them as `<style>` tags), writes the palette CSS into `<style id="presentomatic-theme">`, and sets `data-theme`.
- `THEME_NAMES` in `src/util/frontMatter.js` duplicates the palette keys. It was kept in plain JS so the Node CLI could import it, but `presentomatic.js` doesn't import `frontMatter.js`. Its only consumers are in the browser and tests.
- `src/styles/colors.scss` duplicates the `default` values as the static fallback. `src/styles/presentomatic.scss` is layout, plus a `:where(:root[data-theme]:not([data-theme='default'])) div.slide` block that derives Markdown surfaces from the slide colors.
- The package ships `src/` as source, and Vite builds it on the end user's machine (see CLAUDE.md). Toolchain behavior therefore matters on a real global install.

### Spike results (throwaway Vite 7 project, both `vite build` and the dev server)

- `import.meta.glob('./themes/[!_]*.scss', { query: '?inline', import: 'default' })` lists only non-partial files and produces one lazily loaded chunk per theme.
- In `?inline` output, plain-CSS `@import`s of package files (`highlight.js/styles/nord.css`, `github-markdown-css/github-markdown-dark.css`) are inlined, also when they are reached through a `@use`d partial. No `@import` is left in the output.
- Sass `@import` of a `.scss` file (e.g. `highlight.js/scss/github-dark.scss`) works but prints a Dart Sass deprecation warning. Use `@use` for `.scss` files and keep `@import` only for `.css` files, which Sass passes through as plain CSS.
- Not covered by the spike: a freshly installed global package. That is what `npm run test:install` checks.

## Goals / Non-Goals

**Goals:**

- A new theme is one `.scss` file plus a README row, and tests point out anything missing.
- Rendered output is unchanged for every existing theme, except for the specified Mermaid override behavior.

**Non-Goals:**

- Themes that change fonts or layout. `_layout.scss` is shared and not themeable.
- Loading themes from the presentation directory. Presentation CSS already covers user customization.
- Generating README content from theme files.

## Decisions

### 1. Theme file contract

```scss
// src/themes/nord.scss  (Based on: Nord, MIT)
@use 'base-dark';
@import 'highlight.js/styles/nord.css';

:where(:root) {
  --title-slide-bg: #3b4252;
  /* ...all 10 theme variables */
}
```

- The file name (kebab-case) is the theme name.
- `@use 'base-light'` or `@use 'base-dark'` is required. The partial imports the matching `github-markdown-css` file and sets `--pm-base: light|dark` (read for Mermaid `darkMode`).
- The code style uses `@import '<pkg>.css'`, or `@use` for a `.scss` source.
- Variables stay in `:where(:root)` (zero specificity), so presentation `:root` CSS keeps winning, as today.
- `default.scss` additionally sets `--pm-mermaid: native` to keep Mermaid's own per-diagram themes. That marker replaces the `palette === PALETTES.default` check.
- _Alternative:_ keep TS metadata (`base`, `codeStyle`) next to a CSS-only color file. Rejected because it brings back a second place to edit per theme.

### 2. Discovery in `src/themes/index.ts`

`import.meta.glob('./[!_]*.scss', { query: '?inline', import: 'default' })` produces a map from name (taken from the path) to a CSS loader. Exports:

- `THEME_NAMES`: `default` first, then A-Z.
- `loadThemeCss(name)`.

The glob is static, so Vite resolves it at build/serve time on the user's machine. That works because `src/` ships as source.

- _Alternative:_ the CLI scans the folder with `fs` and injects names via `define`, like `MARKDOWN_FILES`. Rejected because the CSS would still need importing, which the glob already does, and it would add CLI code for no gain.

### 3. `applyTheme` injects the theme's CSS text

`applyTheme(name)` falls back to `default` for unknown names, awaits `loadThemeCss`, writes the text into the existing `<style id="presentomatic-theme">`, and sets `data-theme`. It resolves only after the style is in place, which keeps the "applied before slides are shown" guarantee. The theme `<style>` is appended to `<head>` after the presentation `<link>`s, as today's Vite-injected styles are, so cascade order doesn't change.

### 4. Static fallback

`default.scss` is imported normally (not `?inline`) by `Presentomatic.svelte` in place of `colors.scss`. That puts the default variables, Markdown CSS, and code style on the page before any theme is applied. It replaces `colors.scss` and its sync test.

- Risk: the static default rules and the injected theme rules both apply. This is fine for the variables, because both use zero specificity and the later one wins. But the `github-markdown-light` rules from `default` also stay on the page under a dark theme. Today the light and dark Markdown CSS are only loaded on demand.
- **Decision:** import only the `:where(:root)` variables of `default` statically, from a `_default-colors.scss` partial that `default.scss` also `@use`s. Markdown and code CSS are then only ever injected by `applyTheme`, as today.

### 5. Mermaid reads computed variables

`mermaidThemeConfig(readVar: (name) => string)` becomes a pure function of a variable reader:

- It returns `null` when `--pm-mermaid` is `native`.
- `darkMode` comes from `--pm-base`.
- The app calls it after `applyTheme` with `(n) => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim()`.
- Presentation CSS has finished loading by then (slides already wait for it), so overrides are included.

Unit tests pass a fake reader, because jsdom's computed-style support for custom properties is unreliable and shouldn't be relied on.

### 6. `parseFrontMatter(markdown, themeNames)`

The theme list becomes a parameter, and `THEME_NAMES` moves from `frontMatter.js` to `themes/index.ts`. That keeps `frontMatter.js` free of Vite-only syntax. Tests use a small helper that passes the real list.

### 7. `_layout.scss`

`src/styles/presentomatic.scss` moves unchanged to `src/themes/_layout.scss`, including the `[data-theme]:not([data-theme='default'])` surfaces block, so new themes get it automatically. `Presentomatic.svelte` imports it directly. `src/styles/` is then empty and removed.

### 8. Tests read theme files from disk

Vitest doesn't run the CSS pipeline by default, so `?inline` imports may be empty under test. Theme checks therefore read `src/themes/[!_]*.scss` with `fs` and parse `--name: value;` declarations. This is the regex approach the `colors.scss` test already uses. Checks:

- kebab-case names;
- every one of the 10 variables set;
- `@use 'base-light'` or `@use 'base-dark'` present;
- for non-`default` themes, 6-digit hex and WCAG AA contrast for the existing pairs;
- a README themes-table row whose Base column matches the base partial.

`THEME_NAMES` from `index.ts` must equal the on-disk list. That keeps the glob honest.

### 9. Porting without visual change

A one-off check during porting compares every theme's parsed variables against the old `PALETTES` before `palettes.ts`'s tables are deleted. Each code-style import is copied 1:1.

## Risks / Trade-offs

- [The glob or `?inline` behaves differently on a fresh global install] -> `npm run test:install` is a required task. CI already runs it on every PR and release.
- [The Markdown CSS cascade changes because it is now inside the injected `<style>`, not separate Vite-injected tags] -> Same position after presentation links, same selectors. Verify visually on a light and a dark theme with tables, code, and Mermaid.
- [Presentation CSS now recolors diagrams; a deck that overrode `--normal-slide-fg` only for text gets differently colored diagrams] -> This is the intended behavior per the spec. Mention it in the changelog via the commit message.
- [A contributor forgets the README row or a variable] -> Tests fail with a message naming the theme and what's missing.
- [Dart Sass 3 removes `@import`] -> Only `.css` imports remain, and those are plain-CSS imports, which Sass 3 keeps.

## Migration Plan

Internal refactor, with no user migration. Rollback is reverting the commit.
