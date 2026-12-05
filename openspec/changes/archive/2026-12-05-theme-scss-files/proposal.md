# Proposal

## Why

Adding a built-in theme today means editing `src/themes/palettes.ts` (colors, light/dark base, highlight.js style), the `THEME_NAMES` list in `src/util/frontMatter.js` (which a test requires to match exactly, in order), and the README. For `default`, `src/styles/colors.scss` must also be kept in sync. A theme's colors live in TypeScript while everything else about its look lives in CSS. Contributors should be able to add a theme by adding one stylesheet.

## What Changes

- Each built-in theme becomes one `src/themes/<name>.scss` file. The file name is the theme name. The file sets the theme's color variables and pulls in its light or dark Markdown styling and its code-highlighting style.
- Presentomatic discovers the available themes by scanning `src/themes/*.scss` at build/serve time. Files starting with `_` are shared partials, not themes. `default` is listed first, then the others alphabetically.
- `src/styles/presentomatic.scss` (layout, not a theme) moves to `src/themes/_layout.scss`. Themes stay colors-only.
- The color tables in `palettes.ts`, the hard-coded `THEME_NAMES` list, and `src/styles/colors.scss` are removed. `default.scss` also serves as the fallback colors.
- Mermaid diagrams take their colors from the CSS variables in effect, so a presentation's own `:root` overrides now also recolor diagrams. This is a visible behavior change. Today diagrams always use the theme's original colors.
- The 12 existing themes are ported with identical colors and code styles. Apart from the Mermaid change above, every deck renders exactly as before.
- Tests scan the same folder: every theme sets all color variables, non-`default` themes use 6-digit hex and meet WCAG AA contrast, and every theme has a row in the README themes table.
- Out of scope: themes that change fonts or layout, user-supplied themes outside `src/themes/`, and generating README sections from theme files.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `presentation-config`: "Theme colors are overridable" changes so that presentation CSS overriding a theme variable also applies to Mermaid diagrams.

## Impact

- `src/themes/`: new `index.ts` (theme discovery), 12 theme `.scss` files, and the `_layout`, `_base-light`, and `_base-dark` partials. `palettes.ts` shrinks to the variable list and the Mermaid mapping. `applyTheme.ts` injects the theme's stylesheet text.
- `src/styles/`: `presentomatic.scss` moved, `colors.scss` removed. `src/Presentomatic.svelte` imports change.
- `src/util/frontMatter.js`: receives the theme names instead of defining them.
- Tests: `palettes.test.ts`, `frontMatter.test.ts`, `Slide.test.ts`, and `Presentomatic.test.ts`.
- README: a contributor note on adding a theme.
- Toolchain: relies on Vite's `import.meta.glob` and `?inline` CSS. This runs on every user's machine, so `npm run test:install` must pass.
- No new dependencies and no CLI changes.
