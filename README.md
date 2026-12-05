# presentomatic

Markdown presentations made simple.

Presentomatic turns a directory of Markdown files into a browser-based slideshow. Write slides in plain Markdown, run one command, then present them, export to PDF, or publish a static site.

A live example is available at https://tran-engineering.github.io/presentomatic. Its source is the [`example-presentation`](example-presentation) directory in this repository.

## Features

- Slides written in Markdown, separated by `---`
- Syntax highlighting (highlight.js) with click-to-copy code blocks
- [Mermaid](https://mermaid.js.org) diagrams, with a fullscreen pan and zoom view
- Step-by-step list reveals
- Laser pointer
- Multiple Markdown files per presentation
- 12 built-in color themes, plus custom styling with your own CSS files
- Per-deck settings (theme, animations, CSS files) in a front-matter block
- Live reload while you edit
- PDF export and static HTML build

## Installation

Requires Node.js 22.22.2 or newer. Install globally from npm:

```bash
npm i -g presentomatic
```

You can also run it without installing: `npx presentomatic`.

PDF export uses [Puppeteer](https://pptr.dev), which downloads a Chromium build when the package is installed.

## Quick start

Put your Markdown files and assets (images, CSS) in a directory, then run this in that directory:

```bash
presentomatic
```

The presentation is served on port 1337 by default. Open the printed URL, for example http://localhost:1337. Editing `.md` or `.css` files reloads the browser automatically.

Separate slides with `---`:

```md
# My Presentation

---

## Slide 1

Today is a beautiful day.

---

## Slide 2

Tomorrow will also be sunny.
```

## Writing slides

- A slide containing a level-1 heading (`#`) is a title slide; other slides are content slides.
- Use `***` inside a slide to split it into several sections.
- Images and other assets are referenced relative to the presentation directory, for example `![A cat](cat.png)`.
- Links open in a new tab.
- Mermaid diagrams go in ` ```mermaid ` code blocks. Click a diagram to open it fullscreen.
- To reveal list items one at a time with the right arrow key, add an HTML comment with options to the slide:

  ```md
  ## My list

  <!-- {"animate-li": true} -->

  - First
  - Second
  ```

- If a directory contains several `.md` files, they are all available and sorted by file name. Use the previous/next file buttons at the bottom of the screen to switch between them, or open one directly with `?f=<file name>` in the URL. `README.md` is ignored.

The [example presentation](example-presentation) demonstrates each of these features.

## Deck configuration

Start a Markdown file with a front-matter block to configure that deck:

```md
---
theme: nord
animations: false
include_css_files: [brand.css]
---

# My Presentation
```

| Key                 | Value              | Default           | Effect                                                                                                               |
| ------------------- | ------------------ | ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| `theme`             | theme name         | `default`         | Colors the deck with one of the [built-in themes](#themes).                                                          |
| `animations`        | `true` or `false`  | `true`            | `false` turns off slide entrance animations and step-by-step list reveals (lists are shown in full).                 |
| `include_css_files` | list of file names | every `.css` file | Loads only these `.css` files from the presentation directory, in the listed order. An empty list (`[]`) loads none. |

- Settings apply only to the file they are in. Other `.md` files in the same directory keep their own settings.
- The block must start on the first line with `---`, end at the next `---` line, and set at least one of the keys above. Otherwise the file is read as ordinary slides, so files that start with a `---` slide separator keep working.
- Leaving a key out, or leaving its value empty (`theme:`), uses the default. An explicit `null` or `~` is reported as an error.
- Lists can be written inline (`[a.css, b.css]`) or one item per line (`- a.css`).
- `?no-animations` in the URL always turns animations off, even with `animations: true`. PDF export relies on this.
- If the block is not valid YAML, or a value has the wrong type (for example `animations: yes`: use `true` or `false`), the deck shows an error naming the problem instead of the slides. An unknown theme name falls back to `default`, and a listed CSS file that doesn't exist is skipped. Both still show the slides, with a dismissible notice in the top-right corner naming the problem (for a theme, it lists the available themes). The notice is not shown with `?no-animations`, so it never appears in PDF exports. Unknown keys are ignored, with a warning in the browser console only.

## Presenting

| Key         | Action                                 |
| ----------- | -------------------------------------- |
| Right arrow | Next slide (or next list item)         |
| Left arrow  | Previous slide (or previous list item) |
| Home / End  | First / last slide                     |
| L           | Toggle the laser pointer               |
| Esc         | Close the fullscreen diagram           |

The current slide number is kept in the URL hash (for example `#3`), so you can bookmark or share a link to a specific slide.

A thin progress bar along the bottom edge shows how far through the deck you are. It is not shown with `?no-animations`, so it never appears in PDF exports. To hide it, add `.progress-bar { display: none; }` to your own CSS.

## Custom styling

### Themes

Choose a built-in theme with the `theme` key in a deck's [front matter](#deck-configuration). Themes change colors only. Fonts and layout stay the same. A theme also colors code highlighting, tables, and Mermaid diagrams.

| Theme              | Base  | Based on                        |
| ------------------ | ----- | ------------------------------- |
| `default`          | light | The original Presentomatic blue |
| `dark`             | dark  | GitHub dark dimmed              |
| `solarized-light`  | light | Solarized                       |
| `solarized-dark`   | dark  | Solarized                       |
| `nord`             | dark  | Nord                            |
| `dracula`          | dark  | Dracula                         |
| `gruvbox-light`    | light | Gruvbox                         |
| `gruvbox-dark`     | dark  | Gruvbox                         |
| `tokyo-night`      | dark  | Tokyo Night                     |
| `rose-pine`        | dark  | Rosé Pine                       |
| `rose-pine-dawn`   | light | Rosé Pine Dawn                  |
| `catppuccin-mocha` | dark  | Catppuccin Mocha                |

All themes except `default` meet WCAG AA contrast (4.5:1) for text and links. `default` keeps its original colors, so its code text is slightly below that.

### Your own CSS

Presentomatic includes every `.css` file in your presentation directory automatically, or only the files listed in `include_css_files`. To change a theme's colors, set these CSS variables on `:root`. Your values take precedence over every built-in theme, including in Mermaid diagrams (except with `default`, which keeps Mermaid's own diagram colors):

| Variable              | Default          | Role                                                |
| --------------------- | ---------------- | --------------------------------------------------- |
| `--title-slide-bg`    | `#1e5a96`        | Title slide background                              |
| `--title-slide-fg`    | `white`          | Title slide text                                    |
| `--title-slide-link`  | `#ccf`           | Links on title slides                               |
| `--normal-slide-bg`   | `white`          | Content slide background                            |
| `--normal-slide-fg`   | `#1e5a96`        | Content slide text                                  |
| `--normal-slide-link` | `#0969da`        | Links on content slides                             |
| `--code-bg`           | `#333`           | Code block background                               |
| `--code-fg`           | `#999`           | Code block text (syntax colors come from the theme) |
| `--nav-border`        | `black`          | Border of the slide navigation buttons              |
| `--nav-selected`      | `red`            | Border of the current slide's navigation button     |
| `--progress-bar`      | `--nav-selected` | Progress bar along the bottom edge                  |

```css
/* custom.css */
:root {
  --title-slide-bg: #2d1b69;
  --title-slide-fg: #e8d5ff;
}
```

### Theme credits

The built-in themes use colors from these projects. Each is MIT-licensed:

- [Solarized](https://github.com/altercation/solarized/blob/master/LICENSE) by Ethan Schoonover
- [Nord](https://github.com/nordtheme/nord/blob/develop/license) by Sven Greb
- [Dracula](https://github.com/dracula/dracula-theme/blob/main/LICENSE) by Dracula Theme
- [Gruvbox](https://github.com/morhetz/gruvbox#license) by Pavel Pertsev (MIT/X11, stated in the README)
- [Tokyo Night](https://github.com/tokyo-night/tokyo-night-vscode-theme/blob/master/LICENSE.txt) by Enkia
- [Rosé Pine](https://github.com/rose-pine/rose-pine-theme/blob/main/LICENSE)
- [Catppuccin](https://github.com/catppuccin/palette/blob/main/LICENSE), including its [highlight.js theme](https://github.com/catppuccin/highlightjs/blob/main/LICENSE)
- [GitHub Primer](https://github.com/primer/primitives/blob/main/LICENSE) by GitHub, for `dark`

Syntax highlighting styles come from [highlight.js](https://github.com/highlightjs/highlight.js/blob/main/LICENSE) (BSD-3-Clause).

## Commands

Every command takes an optional path to the presentation directory (default: the current directory). The directory must contain at least one `.md` file.

| Command                                     | Description                                                                                                                        |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `presentomatic [serve] [dir]`               | Start the dev server. Option: `-p, --port <port>` (default `1337`).                                                                |
| `presentomatic build [dir]`                 | Build static HTML. Option: `-o, --output <dir>` (default `dist`).                                                                  |
| `presentomatic pdf [dir]`                   | Write one PDF per Markdown file. Options: `-o, --output <dir>` (default `.`), `-p, --port <port>`.                                 |
| `presentomatic setup-github-workflow [dir]` | Write a GitHub Actions workflow that publishes the presentation to GitHub Pages. Option: `-b, --branch <branch>` (default `main`). |

## Exporting and publishing

### Building PDFs

```bash
presentomatic pdf .
```

Creates `<name>.pdf` for each Markdown file, with one landscape A4 page per slide and animations disabled. Each page is captured once the slide has fully rendered, including its theme, CSS, code highlighting, and Mermaid diagrams. A deck that shows an error (for example, invalid front matter) is reported and skipped, and the command exits with a non-zero status.

### Static site

```bash
presentomatic build .
```

Writes static files to `dist/` that can be hosted on any web server.

### Publishing to GitHub Pages

From the root of your presentation repository:

```bash
presentomatic setup-github-workflow
```

This writes `.github/workflows/static.yml`, which builds the presentation and deploys it on every push to `main`. Afterwards, enable GitHub Pages for the repository and set its source to "GitHub Actions". If your slides are in a subdirectory, pass it as an argument, for example `presentomatic setup-github-workflow slides`.

## Development

Requirements: a current Node.js LTS release and npm.

```bash
git clone https://github.com/tran-engineering/presentomatic.git
cd presentomatic
npm ci
npm start
```

`npm start` serves the bundled `example-presentation` directory.

| Script                 | Description                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `npm start`            | Serve `example-presentation`                                                                |
| `npm run build`        | Build `example-presentation` to static HTML                                                 |
| `npm run pdf`          | Export `example-presentation` to PDF                                                        |
| `npm test`             | Run the unit tests (Vitest)                                                                 |
| `npm run test:install` | Slow smoke test: packs the package, installs it globally in a temporary prefix, and runs it |
| `npm run lint`         | Lint with ESLint (`npm run lint:fix` to auto-fix)                                           |
| `npm run format`       | Format with Prettier (`npm run format:check` to only check)                                 |

### How it works

The npm package ships its Svelte source rather than a pre-built bundle. When you run the CLI, `presentomatic.js` starts Vite against the package's own `src/` and `index.html`, with your presentation directory mounted as the public directory. The Markdown files are parsed in the browser by `src/util/MarkdownParser.ts` and rendered by `src/Presentomatic.svelte`. See [CLAUDE.md](CLAUDE.md) for a more detailed architecture overview.

`vite` and `@sveltejs/vite-plugin-svelte` are intentionally pinned to their current major versions because newer majors break `presentomatic serve` for globally installed users. See [CLAUDE.md](CLAUDE.md) before bumping them.

## Contributing

Issues and pull requests are welcome.

1. Open an issue to discuss larger changes first.
2. Create a branch, make your change, and add or update tests where it makes sense.
3. Run `npm test`, `npm run lint`, and `npm run format:check`. Run `npm run test:install` if you touched dependencies or the CLI.
4. Open a pull request against `main`.

Releases are automated with [semantic-release](https://semantic-release.gitbook.io), so please write [Conventional Commit](https://www.conventionalcommits.org) messages (`feat: ...`, `fix: ...`, `docs: ...`). The version and `CHANGELOG.md` are updated automatically.

### Adding a theme

Each built-in theme is one file in `src/themes/`, and the file name is the theme name. Presentomatic finds theme files automatically, so there is no list to update. Files starting with `_` are shared partials, not themes.

1. Copy an existing theme with the same base, for example `src/themes/nord.scss` for a dark theme or `src/themes/solarized-light.scss` for a light one, to `src/themes/<your-theme>.scss` (lowercase, words separated by `-`).
2. Keep `@use 'base-dark';` or switch to `@use 'base-light';`. This selects the light or dark styling for tables, blockquotes, and Mermaid diagrams.
3. Pick a code-highlighting style from [highlight.js](https://highlightjs.org/demo) and import it, for example `@import 'highlight.js/styles/base16/<style>.css';`. Use `@import` for `.css` files and `@use` for `.scss` files.
4. Set all ten color variables from [Your own CSS](#your-own-css) in the `:where(:root)` block, as 6-digit hex colors. Text and links must reach WCAG AA contrast (4.5:1) against their background.
5. Add a row to the [Themes](#themes) table, and a line under [Theme credits](#theme-credits) if the colors come from another project. Note the source and license in a comment at the top of the theme file.
6. Run `npm test`. It checks every theme file and names anything that is missing. Then look at your theme with `npm start` and `theme: <your-theme>` in a deck's front matter.

## License

[MIT](LICENSE)

## Haiku

_Pause, then the next slide —_  
_the room leans forward slightly._  
_One clear idea, held._
