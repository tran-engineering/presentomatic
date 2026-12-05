# Design

## Context

`src/Presentomatic.svelte` owns `slides`, `currentSlide`, `disableAnimations` (from front matter or URL), and `urlDisablesAnimations` (`?no-animations`, which the `pdf` command sets). Overlays that must never reach a PDF already check `urlDisablesAnimations`: `ConfigNotice` is wrapped in `{#if !urlDisablesAnimations}`, and `Navigation` gets `hideControls`. Theme colors are CSS custom properties. Every built-in theme defines `--nav-selected`, and `src/themes/variables.ts` lists the theme variables that each theme is tested for. Layout and overlay styles live in `src/themes/_layout.scss`. The bottom `.nav-area` hover strip and the `nav` (at `bottom: 1em`) sit at the bottom of the viewport.

## Goals / Non-Goals

**Goals:**

- A minimal, purely presentational component driven by the existing state, with no new state in `Presentomatic.svelte`.
- No changes to the 13 theme files.

**Non-Goals:**

- Progress within a slide (e.g. `animate-li` list steps). Progress counts whole slides only.
- Progress across multiple Markdown files in the presentation directory.
- A front-matter or CLI switch to turn the bar off (CSS can hide it).
- Making the bar clickable or draggable for navigation.

## Decisions

1. **New `src/presentomatic/ProgressBar.svelte` with props `current` (1-based) and `total`, plus `disableAnimations`.** Rendered in `Presentomatic.svelte` inside the existing `{:else if currentSlide}` branch, guarded by `{#if !urlDisablesAnimations}` exactly like `ConfigNotice`. The error branch and PDF mode then exclude it for free. _Alternative:_ fold it into `Navigation.svelte`. Rejected: Navigation is about fading interactive controls, and its visibility rules (`hideControls`, fade timer) differ from an always-visible indicator.

2. **Width as a percentage of `current / total`, via an inline `style="width: …%"` on an inner fill element.** With one slide this gives 100%. `total` is never 0 when rendered, because `currentSlide` exists only if there are slides. _Alternative:_ `transform: scaleX()`. Scaling is equally cheap here, but a width percentage is simpler to assert in jsdom tests.

3. **Color: `var(--progress-bar, var(--nav-selected))`.** Using a fallback means none of the themes needs a new variable, and decks can still override it. `--progress-bar` is deliberately _not_ added to `variables.ts`'s per-theme list, so the theme tests don't demand it from every theme. _Alternative:_ add `--progress-bar` to each theme. Rejected: 13 files changed for no visual difference.

4. **Styling in `_layout.scss` (`.progress-bar`):** `position: fixed; left: 0; bottom: 0; width: 100%; height: 4px` (thin; 0.4vmin could also work, but a fixed pixel height stays crisp), `pointer-events: none`, and a z-index above the slides but below the config notice (100) and the Mermaid overlay (1000). Transition: `width 200ms ease-out`, set to `none` when `data-disable-animations="true"`, following the existing `[data-disable-animations='true']` pattern in that file.

5. **Accessibility:** the outer element gets `role="progressbar"`, `aria-valuemin="1"`, `aria-valuemax={total}`, `aria-valuenow={current}`, and an `aria-label` like "Slide 2 of 4". Tests can find it by role.

## Risks / Trade-offs

- [The bar overlaps the bottom 4px of slide content] → It is thin and slides are padded. Decks can hide it with `.progress-bar { display: none }`.
- [The bar overlaps the `.nav-area` hover strip] → `pointer-events: none` keeps hover-to-show-nav working.
- [Low contrast on some themes] → `--nav-selected` is chosen per theme to stand out as an accent. Decks can override `--progress-bar`.
- [The PDF export could include the bar if the guard regresses] → A dedicated test asserts there is no progress bar with `?no-animations`.
