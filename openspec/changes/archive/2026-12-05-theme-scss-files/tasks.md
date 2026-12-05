# Tasks

## 1. Layout and partials

- [x] 1.0 Before any code change, take baseline screenshots (outside the repo) of `default`, `solarized-light`, and `nord` on a temporary deck with a title slide, a table, a code block, and a Mermaid diagram. Verify one screenshot per theme and slide exists, for use in 5.1.
- [x] 1.1 Move `src/styles/presentomatic.scss` unchanged to `src/themes/_layout.scss` and update the import in `src/Presentomatic.svelte`. Verify `npm test` passes and `npm run build` succeeds.
- [x] 1.2 Create `src/themes/_base-light.scss` and `_base-dark.scss`, each `@import`ing the matching `github-markdown-css` file and setting `--pm-base: light|dark` in `:where(:root)`. Create `_default-colors.scss` with the 10 `default` variables (values from `src/styles/colors.scss`). Verify `npm run build` compiles with no Sass deprecation warnings.

## 2. Theme files and discovery

- [x] 2.1 Port all 12 palettes from `palettes.ts` into `src/themes/<name>.scss` per design decision 1: base partial, code style (`@import` for `.css`, `@use` for `default`'s `.scss`), variables in `:where(:root)`, and a header comment naming the source and license. `default.scss` `@use`s `_default-colors` and sets `--pm-mermaid: native`. Verify with a temporary test that each file's parsed variables equal the old `PALETTES[name].vars` and its base partial matches `PALETTES[name].base`. Remove that test in 3.4, once `palettes.ts`'s tables are gone.
- [x] 2.2 Create `src/themes/index.ts` with the `import.meta.glob('./[!_]*.scss', { query: '?inline', import: 'default' })` map, `THEME_NAMES` (`default` first, then A-Z), and `loadThemeCss(name)`. Verify in a `vite build` that the output has one chunk per theme and that no `@import` remains in the theme chunks.

## 3. Wire themes into the app

- [x] 3.1 Rewrite `applyTheme(name)` to inject `await loadThemeCss(...)` into `<style id="presentomatic-theme">` (unknown names fall back to `default`) and set `data-theme`. Remove the separate Markdown and code-style imports. Replace the `colors.scss` import in `Presentomatic.svelte` with `_default-colors.scss` and delete `src/styles/colors.scss` and the empty `src/styles/`. Verify the existing theme tests in `Presentomatic.test.ts` pass ("shows no slide until the theme styles are applied", "sets the selected theme", unknown-name fallback).
- [x] 3.2 Change `mermaidThemeConfig` to take a variable reader (design decision 5): `null` for `--pm-mermaid: native`, and `darkMode` from `--pm-base`. Call it after `applyTheme` in `Presentomatic.svelte` with a `getComputedStyle`-backed reader. Update `Slide.test.ts` to use a fake reader. Add a unit test that an overridden variable value flows into `themeVariables`. Verify `npx vitest run src/presentomatic/Slide.test.ts src/themes`.
- [x] 3.3 Change `parseFrontMatter(markdown, themeNames)` to take the theme list, remove `THEME_NAMES` from `frontMatter.js`, and pass `THEME_NAMES` from `themes/index.ts` in `Presentomatic.svelte`. Update `frontMatter.test.ts` (via a helper) and the `THEME_NAMES` import in `Presentomatic.test.ts`. Verify `npx vitest run src/util src/Presentomatic.test.ts`.
- [x] 3.4 Reduce `palettes.ts` to `THEME_VARIABLES` and the Mermaid mapping (or fold them into `index.ts`), removing `PALETTES`, `paletteCss`, and the temporary port test from 2.1. Verify `npm run lint` and `npm test` pass.

## 4. Theme tests and contributor docs

- [x] 4.1 Rewrite `src/themes/palettes.test.ts` (or `themes.test.ts`) to read `src/themes/[!_]*.scss` from disk (design decision 8). Check kebab-case names, all 10 variables, a base partial present, 6-digit hex and WCAG AA contrast for non-`default` themes, `THEME_NAMES` matching the files on disk, and a README themes-table row per theme whose Base column matches its partial. Verify the test fails with a clear message when a temporary theme file without a README row is added. Then remove that file.
- [x] 4.2 Add an "Adding a theme" section to the README (contributor-facing): create `src/themes/<name>.scss` from an existing theme, pick the base partial and a highlight.js style, add the table row and credit, and run `npm test`. Also note in the "Your own CSS" section that overrides apply to Mermaid diagrams. Verify `npm run format:check` passes.

## 5. Integration checks

- [x] 5.1 Run `npm start` and check `default`, one light theme (`solarized-light`), and one dark theme (`nord`) on decks with a table, a code block, and a Mermaid diagram. Compare against screenshots taken from the current `main` before starting group 1. Verify colors are identical, and that a presentation CSS override of `--normal-slide-fg` recolors the diagram.
- [x] 5.2 Run `npm run test:install` and verify `presentomatic serve` works from a fresh global install.
- [x] 5.3 Run `npm test`, `npm run lint`, `npm run format:check`, and `npm run pdf` (with `PUPPETEER_EXECUTABLE_PATH` set if no bundled Chrome). Verify all pass and the example PDF page counts are unchanged.
