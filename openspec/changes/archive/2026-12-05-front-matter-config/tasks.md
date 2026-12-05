# Tasks

## 1. Dependency setup

- [x] 1.1 Add `js-yaml` (current major) as a direct `dependencies` entry in `package.json` and install it. Verify `npm ls js-yaml` shows it as a top-level dependency.

## 2. Front-matter module

- [x] 2.1 Create `src/util/frontMatter.js` (JSDoc-typed). Detect the block per the spec (first line `---`, closing `---`, at least one supported key), parse it with `js-yaml` safe load, and return `{ config, body, errors, warnings }` with defaults applied. Export the defaults and built-in theme names. Verify `npm run lint` and `svelte-check` pass on it.
- [x] 2.2 Add `src/util/frontMatter.test.ts`. Cover: no front matter (unchanged body, defaults); a leading `---` block without supported keys (left alone); front matter not on line 1 (left alone); each key parsed; inline and block YAML lists; wrong types and YAML syntax errors producing errors; unknown keys and an unknown theme producing warnings. Verify with `npx vitest run src/util/frontMatter.test.ts`.

## 3. Apply config in the app

- [x] 3.1 In `src/Presentomatic.svelte`, run the front-matter module on the fetched text, pass `body` to `MarkdownParser.mdToSlides`, and render an error panel instead of slides when `errors` is non-empty. Verify with a new `Presentomatic.test.ts` case: a deck with front matter has no extra slide, and slide 1 is the first real slide.
- [x] 3.2 Add a `Presentomatic.test.ts` case where malformed front matter (e.g. `animations: "maybe"`) shows the error panel and no slides. Verify that test passes.
- [x] 3.3 Combine the animation flags (`?no-animations` OR `animations: false`) into the single `disableAnimations` passed to `Slide` and `Navigation`. Verify with tests: `animations: false` yields `data-disable-animations="true"`, and `?no-animations` wins over `animations: true`.
- [x] 3.4 Compute the effective CSS list from `include_css_files` against `CSS_FILES` (listed order, unknown names warned and skipped, absent key means all), and use it in the `<svelte:head>` loop. Verify with tests for subset and order, an unknown name (with a `console.warn` spy), and an empty list.
- [x] 3.5 Resolve the theme name from the config (unknown names fall back to `default` with a warning) and set `document.documentElement.dataset.theme`. Verify with a test that `theme: nord` sets `data-theme="nord"` and `theme: neon` falls back to `default` with a `console.warn`.

## 4. Theme contract

- [x] 4.1 Replace the hard-coded colors in `src/styles/presentomatic.scss` (`#ccf`, `.hljs` `#999`/`#333`, nav `black`/`white`/`red`) with the theme variables from design 4a, and put their `default` values in `src/styles/colors.scss` under `:where(:root)`. Verify `npm test` passes and the example deck looks identical before and after (compare `npm start` screenshots).
- [x] 4.2 Create `src/themes/palettes.ts` with the `default` palette (`base`, `vars`, `codeStyle`), and inject the selected palette as a `:where(:root)` `<style>` from `Presentomatic.svelte`. Verify with tests: the `default` vars equal the values in `colors.scss`, every palette defines every variable, and `THEME_NAMES` from `frontMatter.js` equals the palette keys.
- [x] 4.3 Replace the static `github-markdown-light.css` and `github-dark.scss` imports with theme-driven dynamic imports (Markdown CSS by `base`, plus the palette's `codeStyle`), awaited before the first slide is set. Verify with a test that no slide renders before the theme's style imports resolve.
- [x] 4.4 Pass the palette's Mermaid config to `Slide.svelte`: `default` leaves Mermaid's own per-diagram themes untouched, and every other palette calls `mermaid.initialize` with `theme: 'base'` and palette-derived `themeVariables` before `mermaid.run` (design 4c). Verify with tests that a non-default palette initializes Mermaid with its config before rendering, and that `default` never calls `initialize`.
- [x] 4.5 Document the theme variables and their roles in the README "Custom styling" table. Verify every variable in the `default` palette is listed.

## 5. Built-in palettes

- [x] 5.1 Verify the upstream license of each palette (Solarized, Nord, Dracula, Gruvbox, Tokyo Night, Rosé Pine, Catppuccin) and add an attribution section to the README. Drop any palette whose license doesn't allow redistribution. Verify each attribution links to its upstream LICENSE.
- [x] 5.2 Add the `dark`, `solarized-light`, `solarized-dark`, `nord`, `dracula`, `gruvbox-light`, `gruvbox-dark`, `tokyo-night`, `rose-pine`, and `rose-pine-dawn` palettes with their `highlight.js` code styles. Verify with a unit test that every palette's slide and code text/background pairs reach WCAG AA contrast (4.5:1), and by viewing a sample deck with a table, a code block, and a Mermaid diagram in each theme via `npm start`.
- [x] 5.3 Add `catppuccin-mocha`, using the official Catppuccin highlight.js port if it exists and is MIT-licensed, or a custom `src/themes/code/catppuccin-mocha.css` otherwise. Verify with the same contrast test and sample-deck check.
- [x] 5.4 List all built-in themes (name, light/dark base) in the README. Verify the list matches `THEME_NAMES`.

## 6. PDF export

- [x] 6.1 In `presentomatic.js`, import the front-matter module and count `---` lines in the stripped `body` for the `pdf` page count. Verify `npm run pdf` produces exactly one page per slide for the new front-matter example deck (from 7.2).

## 7. Documentation and example

- [x] 7.1 Document front matter in `README.md`: a new "Deck configuration" section covering keys, defaults, the detection rule, URL precedence, errors and warnings, and the pointer to the theme list in "Custom styling". Verify every documented snippet renders as described with `npm start`.
- [x] 7.2 Add an example deck to `example-presentation/` (e.g. `06-configuration.md`) that uses front matter with `theme: nord`, and add it to the table in `00-examples.md`. Verify it renders with the Nord theme and no blank first slide via `npm start`.

## 8. Integration checks

- [x] 8.1 Run `npm test`, `npm run lint`, and `npm run format:check`. Verify all pass.
- [x] 8.2 Run `npm run test:install`. Verify the globally installed CLI still serves (catches the new runtime dependency failing to resolve in a real install).
- [x] 8.3 Run `npm run build` and open the built output. Verify an existing example deck without front matter renders exactly as before (default theme, animations, all CSS).
