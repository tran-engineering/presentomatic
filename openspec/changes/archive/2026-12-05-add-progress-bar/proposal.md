# Proposal

## Why

While presenting, neither the speaker nor the audience can tell how far into the deck they are. The slide-number navigation fades out after 3 seconds and only shows up when the mouse moves. A thin, always-visible progress bar shows how much of the deck is done without getting in the way of the slide.

## What Changes

- Add a thin horizontal progress bar along the bottom edge of the viewport. It fills in proportion to the current slide's position in the deck (slide `n` of `N` → `n / N`).
- The bar updates whenever the current slide changes (keys, clicks, Home/End, URL hash).
- The bar appears only in normal presentation mode. It is not rendered with `?no-animations`, which the `pdf` command uses, so it never ends up in a PDF export. It is also absent while the error panel is shown.
- The bar takes its color from the active theme, and a deck's own CSS can override it.
- When animations are disabled, the bar's width changes instantly instead of animating.

No breaking changes. There is no configuration switch to turn the bar off; a deck can hide it with its own CSS.

## Capabilities

### New Capabilities

- `presentation-progress`: shows the audience how far through the deck the current slide is during a normal presentation.

### Modified Capabilities

(none — `presentation-config` is unchanged: the bar adds no front-matter key, it only follows the existing `animations` setting)

## Impact

- New Svelte component `src/presentomatic/ProgressBar.svelte`, rendered from `src/Presentomatic.svelte`.
- Styling in `src/themes/_layout.scss`. A new optional CSS variable `--progress-bar` falls back to each theme's existing `--nav-selected`, so the theme files don't need to change.
- Tests in `src/Presentomatic.test.ts` (and a small component test).
- No new dependencies. No effect on the `pdf` / `build` commands' output.
