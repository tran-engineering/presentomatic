# Proposal

## Why

Presentation-wide settings can only be set outside the Markdown today. Animations are turned off with the `?no-animations` URL parameter. The look is changed by dropping `.css` files into the directory, and every one of them applies to every deck. Authors cannot say "this deck uses the dark theme, has no animations, and only uses `brand.css`" in the deck itself. That matters most when one directory holds several `.md` decks that should look or behave differently.

## What Changes

- An optional YAML front-matter block at the very top of a `.md` file configures that deck. It opens and closes with `---`.
- Three supported keys:
  - `theme` (string): picks one of 12 built-in, colors-only themes: `default` (the current blue look, unchanged), `dark`, `solarized-light`, `solarized-dark`, `nord`, `dracula`, `gruvbox-light`, `gruvbox-dark`, `tokyo-night`, `rose-pine`, `rose-pine-dawn`, and `catppuccin-mocha`. A theme colors the slides, links, code blocks and syntax highlighting, Markdown elements, Mermaid diagrams, and navigation. Fonts and layout stay the same.
  - `animations` (boolean): `false` disables slide entrance animations and `animate-li` list reveals for the deck.
  - `include_css_files` (array of strings): lists the presentation-directory `.css` files to load for this deck, in order, instead of all of them.
- The remaining hard-coded colors in the slide styles become documented CSS variables, so user CSS can override any theme color.
- The front-matter block is never rendered as a slide and never produces an empty slide.
- Files without front matter behave exactly as today: default theme, animations on, every `.css` file included.
- A leading `---` block counts as front matter only if it contains at least one known key. Other leading `---` content keeps today's behavior.
- Malformed front matter (YAML syntax errors, wrong value types) shows an error in place of the slides. Unknown keys, unknown theme names, and CSS file names not in the directory log a console warning and are ignored.
- The `?no-animations` URL parameter still forces animations off, whatever the front matter says. The `pdf` command relies on this.
- The `pdf` command counts pages without the front-matter delimiters, so decks with front matter don't get extra blank PDF pages.
- No breaking changes for existing decks.

## Capabilities

### New Capabilities

- `presentation-config`: per-deck configuration declared in a Markdown file's front matter. It covers how the block is detected and parsed, the supported keys (`theme`, `animations`, `include_css_files`) and their defaults, the built-in colors-only themes and their overridable CSS variables, precedence over URL parameters, and error handling for invalid configuration.

### Modified Capabilities

<!-- None: openspec/specs/ has no existing capabilities. -->

## Impact

- **Code**:
  - `src/util/MarkdownParser.ts`: strip front matter before slide splitting.
  - New shared front-matter module under `src/util/`.
  - `src/Presentomatic.svelte`: apply the theme, animation flag, and CSS selection, and render config errors.
  - New `src/themes/`: palette data, plus a custom code style for `catppuccin-mocha` if no suitable upstream one exists.
  - `src/styles/colors.scss` and `src/styles/presentomatic.scss`: hard-coded colors become theme variables.
  - `src/presentomatic/Slide.svelte`: Mermaid light/dark theme initialization.
  - The static Markdown and code-highlighting style imports in `Presentomatic.svelte` become theme-dependent dynamic imports.
  - `presentomatic.js`: `pdf` page counting.
- **Dependencies**: `js-yaml` becomes a direct dependency. It is currently only a transitive dependency via `semantic-release`, and it must be present at CLI runtime for end users.
- **Dependencies (themes)**: `@catppuccin/highlightjs` (MIT) for the `catppuccin-mocha` code style. Every other code style comes from the installed `highlight.js`, and the dark Markdown styles from `github-markdown-css`.
- **Licensing**: each palette's upstream license must be verified (reportedly MIT), with attribution added to the README.
- **Docs**: README sections "Writing slides" and "Custom styling", including the theme list and every theme variable. Add an example deck using front matter to `example-presentation/`.
- **Tests**: new vitest unit tests for front-matter parsing and for applying the config in `Presentomatic.svelte`.
- **Toolchain**: no change to the pinned Vite and `vite-plugin-svelte` versions. `npm run test:install` should still pass, since a new runtime dependency is resolved through a real global install.
