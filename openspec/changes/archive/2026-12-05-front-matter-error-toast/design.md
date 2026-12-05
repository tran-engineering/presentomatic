# Design

## Context

- `parseFrontMatter()` (`src/util/frontMatter.js`) returns `errors` (blocking, shown in the full-screen `.config-error` panel) and `warnings` (plain strings, only `console.warn`ed). Its warnings mix two kinds: unknown keys (should stay console-only) and an unknown theme (should be shown on screen). There is no way to tell them apart today other than by string matching.
- `resolveCssFiles()` in the same file returns separate `warnings` for missing CSS files. All of these should be shown on screen.
- `Presentomatic.svelte` logs all warnings in `onMount` and renders `Slide`, `Laserpointer`, and `Navigation`. Keyboard navigation is a `<svelte:window on:keydown>` in `Slide.svelte` and `Navigation.svelte`, so any overlay that doesn't capture focus or swallow keys leaves navigation working.
- `presentomatic pdf` opens every deck with `&no-animations` and screenshots the viewport, so any visible overlay would end up in the PDF.
- `frontMatter.js` is plain JS shared with the Node CLI. It must stay free of browser code.
- There is no toast or notification code in the project yet.

## Goals / Non-Goals

**Goals:**

- Only theme and missing-CSS warnings reach the screen, without fragile string matching.
- The notice matches every built-in theme and is readable on light and dark ones.

**Non-Goals:**

- A general-purpose notification system (queue, stacking, severity levels). One notice per deck load is enough.
- Changing what counts as an error vs. a warning.
- Remembering a dismissal across reloads or decks.

## Decisions

### 1. Tag the warnings that should be shown on screen in `frontMatter.js`

Add a separate `notices: string[]` array to `parseFrontMatter`'s result for problems the author should see on screen (currently only an unknown theme), and keep `warnings` for console-only ones (unknown keys). `resolveCssFiles` keeps returning `warnings`, and the app treats all of them as notices.

- The unknown-theme message is pushed to `notices`, not `warnings`. The app logs both `warnings` and `notices` to the console, so console output stays the same.
- _Alternative:_ return `{ kind, message }` objects in `warnings`. This is more general but changes the shape existing tests and callers rely on, for no current benefit.
- _Alternative:_ string-match `"Unknown theme"` in the component. Rejected as fragile.

### 2. Message wording

- Theme: `Unknown theme "neon", using "default". Available themes: default, dark, …` The list comes from `THEME_NAMES`, so it can't drift from the real list. The existing wording already lists the themes; only the "Built-in themes:" label may be changed to "Available themes:".
- CSS: reuse the existing `resolveCssFiles` message (`"missing.css" in include_css_files is not a .css file in the presentation directory, so it is skipped.`).
- Each line is prefixed with nothing. The notice has a heading such as `Front matter in deck.md`, so the file name is not repeated on each line.

### 3. A small `ConfigNotice.svelte` component, rendered by `Presentomatic.svelte`

Props: `title: string` and `messages: string[]`, plus local `dismissed` state. It renders only when `messages.length > 0 && !dismissed`, as a fixed box in a top corner, away from the bottom navigation bar and file menu. It has `role="status"` (polite, non-blocking; `alert` is already used by the blocking error panel) and a close `<button aria-label="Dismiss">`.

- It does not auto-dismiss: a fade-out timer could hide the message before the author looks, and the author can close it with one click. _Alternative:_ auto-dismiss after N seconds. Rejected for that reason. It is easy to add later.
- The close button doesn't take focus on mount, so arrow, space, and other keys keep reaching the existing window keydown handlers.
- Colors use the theme CSS variables (e.g. `--normal-slide-bg`/`--normal-slide-fg` with a contrasting border), so the notice follows the active theme. Styles go in `src/styles/presentomatic.scss` next to `.config-error`.

### 4. Hide it for `?no-animations`

`Presentomatic.svelte` already has `urlDisablesAnimations`, which is also the signal `Navigation` uses to hide its controls in PDF mode (`hideControls`). The notice is suppressed the same way. _Alternative:_ a dedicated `?no-notices` flag. Rejected because it adds CLI wiring for no gain.

### 5. When the notice appears

Notices are computed together with the front matter and CSS resolution in `onMount`, before the slides are shown, and appear at the same time as the first slide. On a blocking error the existing error panel is shown and the notice is not, so there is only one place to look.

## Risks / Trade-offs

- [The notice covers part of the slide content] → Keep it compact in a top corner with a max width, and make it dismissible.
- [`?no-animations` is also used by people outside PDF export, who will not see the notice] → Acceptable. The console warning still appears, and this matches how navigation controls are already hidden in that mode.
- [Another component later grabs focus or swallows keys] → A test covers arrow-key navigation while the notice is visible.
- [Depends on the unarchived `front-matter-config` change] → Archive `front-matter-config` first. Only its task 8.1 (test/lint/format run) is still open.
