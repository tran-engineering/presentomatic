# Design

## Context

See proposal.md for motivation and specs/presentation-config/spec.md for the required behavior. Current state that shapes the approach:

- The client already fetches the raw `.md` text (`fetch(file)` in `src/Presentomatic.svelte`) and hands it to `MarkdownParser.mdToSlides`. So the config can be read in the browser from text it already has, and the CLI does not need to pass config through Vite `define`.
- `---` is the slide separator. `marked` turns a leading `---` into an `<hr>`, and `htmlToSlides` splits on `<hr>`. So the front-matter block must be removed from the raw text **before** `marked` runs.
- Switching decks in `Navigation.svelte` sets `window.location.search`, which is a full page reload. Each page load shows exactly one deck, so per-deck config needs no teardown or reset logic.
- `CSS_FILES` (from the CLI) lists every `.css` in the presentation directory, and `Presentomatic.svelte` emits a `<link>` for each one in `<svelte:head>`.
- `src/styles/colors.scss` defines the slide color variables on `:root`. The README tells users to override them with their own `:root { ... }` CSS.
- The `pdf` command in `presentomatic.js` counts pages by counting lines equal to `---` in the raw file. Front-matter delimiters would inflate that count.
- `tsconfig.app.json` has `allowJs`/`checkJs`, and the package ships `src/` as source. So a plain `.js` module under `src/util/` can be imported by both the Svelte app and the Node CLI.

## Goals / Non-Goals

**Goals:**

- One front-matter implementation shared by the browser app and the `pdf` command.
- Zero behavior change for decks without front matter.
- Built-in, colors-only themes that user CSS can still override with the documented `:root { --var: ... }` pattern.
- A deck downloads only its own theme's code and Markdown styles.

**Non-Goals:**

- Per-slide configuration in front matter. Per-slide options stay in the existing `<!-- {...} -->` comments.
- A directory-wide config file, or CLI flags for these settings.
- User-defined named themes. Custom looks remain plain CSS files.
- Fonts, spacing, or layout per theme. Themes are colors only.
- Choosing a theme with a URL parameter or CLI flag.
- Checking that listed CSS files exist on the server. Validation is against `CSS_FILES`, the list the CLI already computes.

## Decisions

### 1. A shared plain-JS module `src/util/frontMatter.js`

It exports a function that takes raw Markdown and returns `{ config, body, errors, warnings }`. `config` holds the resolved values with defaults applied, and `body` is the Markdown with the block removed. Detection follows the spec's rule: first line `---`, a closing `---`, and at least one line starting with a supported key and `:`. The module also exports the defaults and the list of built-in theme names.

- _Why JS, not TS_: `presentomatic.js` runs in plain Node with no build step, and it must import the same detection logic for `pdf` page counting. Types come from JSDoc, which `checkJs` already verifies.
- _Alternative_: duplicate a small regex in `presentomatic.js`. Rejected, because the two copies could drift and make the PDF page count disagree with the rendered slides.
- _Alternative_: count pages in the browser via Puppeteer. Rejected as a larger change to the `pdf` flow for no extra benefit.

### 2. Parse with `js-yaml` as a direct dependency

The block's content is parsed with `js-yaml`'s safe `load`. The result must be a plain object, or the deck reports an error. Each supported key's type is checked by hand: `theme` must be a string, `animations` a boolean, and `include_css_files` an array of strings.

- _Why_: the spec promises YAML (inline `[a, b]` lists, block `- a` lists, quoted strings), and a hand-rolled parser would get edge cases wrong. `js-yaml` is already in the tree, as a transitive dependency of `semantic-release`.
- _Must be a direct dependency_: end users install with `npm i -g`, and transitive dev tooling is not guaranteed to exist at runtime.
- _Alternative_: `gray-matter`. Rejected, because its detection rules differ from ours (it treats any leading `---` block as front matter, which would break today's decks that start with `---`).

### 3. Strip before parsing; the parser stays config-agnostic

`MarkdownParser.mdToSlides` receives the already-stripped `body`. `Presentomatic.svelte` calls the front-matter module first, keeps `config`, and passes `body` on. `MarkdownParser` keeps one job, and its existing tests are unaffected.

### 4a. Theme contract: CSS custom properties

Themes are sets of CSS custom properties. Fonts and layout are never touched. The four existing variables stay (`--title-slide-bg`, `--title-slide-fg`, `--normal-slide-bg`, `--normal-slide-fg`), and the hard-coded colors in `presentomatic.scss` become new variables:

| Variable                          | Replaces                  | Used for                                                                                          |
| --------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------- |
| `--title-slide-link`              | `#ccf`                    | links on title slides                                                                             |
| `--normal-slide-link`             | (Markdown CSS link color) | links on content slides; falls back to the Markdown CSS's own link color when unset               |
| `--code-bg` / `--code-fg`         | `#333` / `#999`           | code block background and base text (`.hljs` currently overrides the code style's own background) |
| `--nav-border` / `--nav-selected` | `black` / `red`           | navigation button border and selected-slide border                                                |

`default` sets every variable to today's literal value, so the `default` theme renders exactly as now (spec: "Default theme preserves the current look"). `Presentomatic.svelte` sets `document.documentElement.dataset.theme` to the resolved name, as a styling and debugging hook.

### 4b. Palettes are data, injected with zero specificity

`src/themes/palettes.ts` holds one entry per theme: `{ base: 'light' | 'dark', vars: { ... }, codeStyle: () => import('...') }`. The app injects one `<style>` element containing `:where(:root) { --var: value; ... }` for the selected palette.

- _Why `:where`_: zero specificity means a user's `:root { ... }` (specificity 0,1,0) always wins, whatever the stylesheet order. Vite's dev style injection and `<svelte:head>` links don't guarantee an order.
- _Why data, not SCSS_: one source of truth that unit tests can check. Every palette must define every variable, text/background pairs must meet WCAG AA contrast, and the palette names must match `THEME_NAMES`.
- _Alternative_: one SCSS block per theme under `:where(:root[data-theme='...'])`. Rejected, because nothing could test them, and every palette's CSS would ship in the main bundle.
- `colors.scss` keeps the `default` values under `:where(:root)` as a fallback (for example, in tests or before the fetch completes). A test asserts they equal the `default` palette.
- `frontMatter.js` exports `THEME_NAMES` as a plain array and does not import `palettes.ts`, so the Node CLI (`pdf` page counting) never evaluates browser CSS imports. A test asserts `THEME_NAMES` equals the palette keys.

### 4c. Theme-dependent styles are loaded dynamically, before the first slide

The static imports of `github-markdown-css/github-markdown-light.css` and `highlight.js/scss/github-dark.scss` in `Presentomatic.svelte` are removed. After parsing the front matter, the app:

1. dynamically imports `github-markdown-light.css` or `github-markdown-dark.css` according to the palette's `base`
2. dynamically imports the palette's `codeStyle`
3. injects the palette variables
4. awaits all of these, and only then sets `currentSlide`

This satisfies "Theme applied before slides are shown", and means the `pdf` command's existing 300 ms wait always captures themed slides. Vite emits each dynamically imported stylesheet as its own CSS chunk, so a deck only downloads its own theme's styles.

Mermaid: Mermaid 12 picks a theme per diagram type (for example `redux-color` with the `neo` look for flowcharts and sequence diagrams), and any top-level `theme` overrides all of them. So:

- `default` never calls `mermaid.initialize`, keeping Mermaid's own per-diagram themes (the current look). Passing `theme: 'default'` was tried and visibly changed today's diagrams.
- Every other palette initializes Mermaid with `theme: 'base'` and `themeVariables` derived from the palette (`darkMode` from `base`, node fill from `--code-bg`, text and lines from `--normal-slide-fg`, borders from `--normal-slide-link`, edge-label background from `--normal-slide-bg`). Mermaid's generic `dark` theme was tried first. Its near-black nodes didn't match the palettes, which the spec's "consistent with the palette" scenario requires.

`mermaidThemeConfig(palette)` in `palettes.ts` builds this config (or `null`), and `Presentomatic.svelte` passes it to `Slide.svelte` as the `mermaidTheme` prop.

### 4d. Markdown surfaces follow the palette

`github-markdown-css` hard-codes GitHub's greys for table rows and borders, `pre` (including the box behind diagrams), blockquote borders, and heading rules. On Nord or Solarized those clashed with the palette. For every theme except `default`, `presentomatic.scss` derives these surfaces from the slide's own text color with `color-mix(... currentColor N%, transparent)`, under `:where(:root[data-theme]:not([data-theme='default'])) div.slide`. This needs no extra variables, fits every palette and title slides automatically, and leaves `default` pixel-identical. `:where` keeps the specificity low enough for presentation CSS to override.

### 4e. Fixes found while moving colors to variables

- `--normal-slide-bg` was documented as the content-slide background but was never applied (the white came from `github-markdown-light.css`). `div.slide` now sets `background-color: var(--normal-slide-bg)`, which is still `white` for `default`.
- `MermaidOverlay.svelte` hard-coded a `#fff` panel behind fullscreen diagrams, which would be unreadable with dark diagram text. It now uses `--normal-slide-bg`.

Code styles come from the installed `highlight.js` (`styles/` and `styles/base16/`), for example `nord.css`, `base16/dracula.css`, `base16/solarized-light.css`, `base16/gruvbox-dark-medium.css`, `tokyo-night-dark.css`, `rose-pine.css`, and `rose-pine-dawn.css`. `default` keeps `github-dark` and `dark` uses `github-dark-dimmed`. `catppuccin-mocha` has no bundled `highlight.js` style, so it uses `catppuccin-mocha.css` from the official, MIT-licensed `@catppuccin/highlightjs` package (a new runtime dependency, about 28 KB).

### 5. One effective animation flag

`disableAnimations = urlHasNoAnimations || config.animations === false`. It replaces the current URL-only flag, and the same prop flows into `Slide.svelte` and `Navigation.svelte`. `Slide.svelte` already skips both entrance animations and `animate-li` hiding when `disableAnimations` is true, so it needs no new logic. Arrow keys still step through `animate-li` items (all visible), which is today's `?no-animations` behavior.

### 6. CSS selection resolved against `CSS_FILES`

If `include_css_files` is absent, the effective list is `CSS_FILES`. If it's present, the effective list is the listed names that appear in `CSS_FILES`, in the listed order. Names not in `CSS_FILES` produce a console warning. The `<svelte:head>` loop iterates the effective list. Comparison is by exact file name, since `CSS_FILES` contains bare names from the top-level `readdir`.

### 7. Errors render in place of slides; warnings go to the console

If `errors` is non-empty, `Presentomatic.svelte` renders an error panel that lists them (file name plus messages) and renders no slides. Warnings (unknown keys, unknown theme, unlisted CSS) go to `console.warn` and rendering continues. Hard errors are reserved for cases where the author's intent can't be determined, as the spec requires.

### 8. `pdf` counts pages from the stripped body

`presentomatic.js` imports the front-matter module and counts `---` lines in `body` instead of the raw file. Nothing else in the `pdf` flow changes, because `?no-animations` already forces animations off.

## Risks / Trade-offs

- [The `pdf` page count stays a line-based heuristic] → This change only stops front matter from adding pages. A `---` inside a code block still miscounts, as it does today. This is out of scope.
- [The new runtime dependency is resolved in a real global install] → `npm run test:install` covers this. It runs in CI before release. The Vite and `vite-plugin-svelte` pins are untouched.
- [`js-yaml` in the browser bundle] → It's small, and parsing only happens once per page load. If Vite pre-bundling complains, add it to `optimizeDeps.include` next to `marked`.
- [A deck with invalid front matter exports error pages to PDF] → This is the same visible error the author sees in `serve`. They should fix the front matter. Acceptable.
- [Ambiguous detection: a deck that starts with `---` and has a line like `theme: something` as slide text] → It would now be read as front matter. This is very unlikely, the spec documents the rule, and the author can avoid it by adding a non-key line or not starting the file with `---`.

- [Palette licensing] → Secondary sources report Solarized, Nord, Dracula, Gruvbox, and Catppuccin as MIT. Tokyo Night and Rosé Pine are not yet checked. A task verifies each upstream LICENSE and records attribution in the README before shipping, and drops any theme whose license doesn't allow redistribution.
- [Markdown or Mermaid surfaces clash with a palette] → Addressed by 4c and 4d (palette-derived Mermaid variables and Markdown surfaces). Visual review per theme is part of the palette tasks.
- [`default` code text is 4.43:1, below WCAG AA] → Kept on purpose to preserve the current look. The contrast test exempts `default`, and the README says so.
- [`pdf` captures diagrams before Mermaid finishes] → An existing problem: the fixed 300 ms wait per page captures the first diagram pages of a deck blank, both at HEAD and after this change. It is out of scope here; a follow-up could wait for `pre[mermaid] svg` before capturing.
- [Removing the static style imports changes the bundle] → `default` loads the same two stylesheets as today, just dynamically. `npm run build` and `npm run test:install` cover this.

## Migration Plan

No migration is needed. Decks without front matter are unchanged. Ship in a minor release (`feat:` commit for semantic-release). To roll back, revert the release. Decks that use front matter would then show the block as an extra first slide, which is visible but harmless.
