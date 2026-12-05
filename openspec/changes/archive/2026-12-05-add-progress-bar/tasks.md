# Tasks

## 1. Progress bar component

- [x] 1.1 Create `src/presentomatic/ProgressBar.svelte` with props `current`, `total`, `disableAnimations`. It renders an outer `.progress-bar` element (`role="progressbar"`, `aria-valuemin="1"`, `aria-valuemax`, `aria-valuenow`, `aria-label="Slide {current} of {total}"`, `data-disable-animations`) and an inner fill with `width: {current / total * 100}%`. Verify that `npx svelte-check` / `npm run lint` passes.
- [x] 1.2 Add `src/presentomatic/ProgressBar.test.ts` covering 1 of 4 → 25%, 4 of 4 → 100%, 1 of 1 → 100%, the aria values/label, and `data-disable-animations` reflecting the prop. Verify with `npx vitest run src/presentomatic/ProgressBar.test.ts`.

## 2. Styling

- [x] 2.1 Add `.progress-bar` styles to `src/themes/_layout.scss`: fixed to the bottom edge, full width, 4px high, `pointer-events: none`, z-index above the slides and below the config notice (100); fill color `var(--progress-bar, var(--nav-selected))`; `transition: width 200ms ease-out`, and `transition: none` under `[data-disable-animations='true']`. Leave `--progress-bar` out of `src/themes/variables.ts`'s per-theme list. Verify that `npm test` (theme tests) still passes and that the bar shows in the theme color with `npm start`.
- [x] 2.2 Document the bar in `README.md`: mention it under "Presenting" (hidden with `?no-animations` / in PDFs), and add a `--progress-bar` row (default: the theme's `--nav-selected`) to the CSS variable table under "Your own CSS", including how to hide it (`.progress-bar { display: none }`). Verify with `npm run format:check`.

## 3. Wiring into the presentation

- [x] 3.1 Render `<ProgressBar current={getSlideNum(currentSlide)} total={slides.length} {disableAnimations} />` in `src/Presentomatic.svelte` inside the `{:else if currentSlide}` branch, guarded by `{#if !urlDisablesAnimations}`. Verify the tests in 3.2 pass.
- [x] 3.2 Add a `progress bar` describe block to `src/Presentomatic.test.ts`: shown at the right width on the first slide; follows the `#3` hash on load; updates after navigating to the next slide and after End; absent with `?no-animations`; present with `animations: false` in the front matter; absent when the error panel is shown for invalid front matter. Verify with `npx vitest run src/Presentomatic.test.ts -t "progress bar"`.

## 4. Integration checks

- [x] 4.1 Run `npm test`, `npm run lint`, and `npm run format:check`. All must pass.
- [x] 4.2 Run `npm run pdf` against `example-presentation/` and confirm that no progress bar appears in the generated PDF pages. With `npm start`, confirm that the bar advances with arrow keys and that hovering the bottom edge still fades the navigation in.
