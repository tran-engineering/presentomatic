# Proposal

## Why

Two common front-matter mistakes — a misspelled `theme` and an `include_css_files` entry that does not exist — are silently "fixed" today: the deck falls back to the `default` theme or skips the stylesheet, and the only trace is a `console.warn` that presentation authors rarely see. The author is left wondering why their theme or CSS isn't applied. A visible, non-blocking notice tells them immediately what went wrong and how to fix it.

## What Changes

- Show a dismissible toast notification in the presentation when the deck's front matter sets a `theme` that is not a built-in theme. The toast names the unknown value and lists every available built-in theme.
- Show a toast when an `include_css_files` entry is not a `.css` file in the presentation directory, naming the missing file.
- The deck still renders as it does today (fallback to `default` theme, missing CSS skipped); the toast is in addition to the existing console warning, not a replacement for it and not a blocking error.
- Several problems in one deck are shown together in a single toast, one line each.
- The toast is never shown in `?no-animations` mode, which `presentomatic pdf` uses, so it can never be captured in a PDF export.
- Out of scope: unknown front-matter keys (they stay console-only), hard errors (they keep using the existing full-screen error panel), and reporting warnings in the `pdf` command's terminal output.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `presentation-config`: the "Built-in themes" and "CSS file selection" requirements change from "console warning only" to "console warning plus an on-screen notice"; a new requirement defines how front-matter warnings are shown on screen (toast, dismissal, PDF exclusion).

  Note: `presentation-config` is introduced by the still-open change `front-matter-config` and is not yet in `openspec/specs/`. That change must be archived before this one can be archived.

## Impact

- `src/Presentomatic.svelte`: collect the theme and CSS warnings and render the toast.
- New component `src/presentomatic/Toast.svelte` (or similar) plus styles in `src/styles/presentomatic.scss`, using theme CSS variables so it matches every built-in theme.
- `src/util/frontMatter.js`: warnings need to be distinguishable by kind so only theme and CSS warnings reach the toast (unknown-key warnings stay console-only).
- Tests in `src/Presentomatic.test.ts` and `src/util/frontMatter.test.ts`.
- README: mention the notice in the front-matter section.
- No new dependencies; no CLI changes.
