# Tasks

## 1. Separate on-screen notices from console-only warnings

- [x] 1.1 In `src/util/frontMatter.js`, add `notices: string[]` to the `FrontMatterResult` typedef and to every return path of `parseFrontMatter`. Push the unknown-theme message to `notices` instead of `warnings`, worded `Unknown theme "<name>", using "default". Available themes: <THEME_NAMES joined by ", ">.` Unknown-key messages stay in `warnings`. Verify `npm run lint` and `svelte-check` pass.
- [x] 1.2 Update `src/util/frontMatter.test.ts`: an unknown theme yields one `notices` entry naming the value and containing every `THEME_NAMES` entry, and no `warnings` entry. An unknown key yields a `warnings` entry and no `notices`. A valid file yields empty `notices`. Verify with `npx vitest run src/util/frontMatter.test.ts`.

## 2. Notice component and wiring

- [x] 2.1 Create `src/presentomatic/ConfigNotice.svelte` with `title` and `messages` props, local `dismissed` state, `role="status"`, one list item per message, and a close `<button aria-label="Dismiss">`. It must not take focus on mount. Add styles to `src/styles/presentomatic.scss`: fixed in a top corner, a max width, and colors from the theme CSS variables. Verify `npm run lint` and `svelte-check` pass.
- [x] 2.2 In `src/Presentomatic.svelte`, collect `[...notices, ...css.warnings]` into a `configNotices` array, keep logging `warnings`, `notices`, and CSS warnings with `console.warn`, and render `<ConfigNotice title="Front matter in {file}" messages={configNotices} />` only when slides are shown (not with the error panel) and `urlDisablesAnimations` is false. Verify with the tests in 2.3.
- [x] 2.3 Add `Presentomatic.test.ts` cases under `front matter`: (a) `theme: neon` shows slides plus a `status` notice containing `neon` and all built-in theme names, and still writes the console warning; (b) `include_css_files: [b.css, missing.css]` loads `b.css` and shows a notice naming `missing.css`; (c) both problems give a single notice with two list items; (d) clicking Dismiss removes the notice and keeps the slide; (e) with the notice visible, an ArrowRight keydown advances to slide 2; (f) a valid deck and an unknown-key-only deck show no notice; (g) with `?no-animations` and `theme: neon`, no notice is rendered; (h) invalid front matter shows the error panel and no notice. Verify with `npx vitest run src/Presentomatic.test.ts`.
- [x] 2.4 Check the notice manually with `npm start` against a temporary copy of `example-presentation` with `theme: neon` and a missing CSS entry, under a light theme and a dark theme. Verify it is readable, does not overlap the bottom navigation, and that `npm run pdf` on that deck produces pages without the notice. Remove the temporary deck afterwards.

## 3. Documentation

- [x] 3.1 Update the README's front-matter section (the bullet that says unknown themes and missing CSS files are "ignored, with a warning in the browser console") to say these two problems also show a dismissible notice on the slides, which is not shown in PDF export, and that unknown keys remain console-only. Verify the README renders correctly and passes `npm run format:check`.

## 4. Integration check

- [x] 4.1 Run `npm test`, `npm run lint`, and `npm run format:check`. Verify all pass.

## Workflow follow-up

- Archive `front-matter-config` before archiving this change. This change's spec delta modifies `presentation-config` requirements that only exist once that change is archived.
