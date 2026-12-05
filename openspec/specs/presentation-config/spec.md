# presentation-config Specification

## Purpose

Lets a presentation author configure a single Markdown deck from inside the file itself: its theme, whether it animates, and which CSS files it loads. This happens through an optional front-matter block that is never rendered as a slide.

## Requirements

### Requirement: Front-matter detection

A Markdown file SHALL be treated as having front matter only when its first line is exactly `---`, a later line is exactly `---`, and at least one line between them starts with a supported key (`theme`, `animations`, `include_css_files`) followed by `:`. Otherwise the file SHALL be processed exactly as it is without this feature.

#### Scenario: Block with a supported key is front matter

- **WHEN** a file starts with `---`, then `theme: dark`, then `---`, then `# Title`
- **THEN** the lines from the first `---` through the closing `---` are treated as front matter

#### Scenario: Leading separator without supported keys is not front matter

- **WHEN** a file starts with `---`, then `# Title`, then `---`, then `## Slide 2`
- **THEN** the file is processed as it is today, with no front matter

#### Scenario: Front matter not on the first line

- **WHEN** a file contains `theme: dark` between two `---` lines that are not at the start of the file
- **THEN** that block is treated as ordinary slide content

### Requirement: Front matter is not rendered

When a file has front matter, the front-matter block SHALL be removed before the file is split into slides. It MUST NOT produce a slide, an empty slide, or visible content.

#### Scenario: Slide count excludes front matter

- **WHEN** a file has a front-matter block followed by three slides separated by `---`
- **THEN** the presentation has exactly three slides, and slide 1 is the first slide after the block

### Requirement: Defaults without front matter

A file without front matter, or a front-matter key that is omitted, SHALL use the defaults: theme `default`, animations enabled, and every `.css` file in the presentation directory included.

#### Scenario: File without front matter

- **WHEN** a deck has no front matter and the presentation directory contains `a.css` and `b.css`
- **THEN** the deck uses the default theme, animates, and loads both `a.css` and `b.css`

#### Scenario: Partial front matter

- **WHEN** a deck's front matter sets only `animations: false`
- **THEN** the deck uses the default theme and loads every `.css` file in the directory

### Requirement: Built-in themes

The `theme` key SHALL select one of the built-in themes: `default`, `dark`, `solarized-light`, `solarized-dark`, `nord`, `dracula`, `gruvbox-light`, `gruvbox-dark`, `tokyo-night`, `rose-pine`, `rose-pine-dawn`, `catppuccin-mocha`. An unknown name SHALL fall back to `default` with a browser console warning and an on-screen configuration notice that names the unknown value and lists every built-in theme.

#### Scenario: Built-in theme selected

- **WHEN** a deck's front matter sets `theme: nord`
- **THEN** the deck is rendered with the Nord colors

#### Scenario: Unknown theme name

- **WHEN** a deck's front matter sets `theme: neon`
- **THEN** the deck uses the `default` theme and a warning naming `neon` is written to the browser console

#### Scenario: Unknown theme name is shown on screen

- **WHEN** a deck's front matter sets `theme: neon`
- **THEN** the deck's slides are shown, and a configuration notice is visible that names `neon` and lists all twelve built-in theme names

### Requirement: Themes change colors only

Themes SHALL change colors only. Fonts, font sizes, spacing, and layout MUST be identical under every theme.

#### Scenario: Same layout across themes

- **WHEN** the same deck is rendered with `theme: default` and with `theme: dracula`
- **THEN** slide text uses the same font and size and occupies the same positions in both

### Requirement: Themes cover every rendered element

A theme SHALL color title and content slides, links, code blocks and their syntax highlighting, Markdown elements (tables, blockquotes, inline code), Mermaid diagrams, and the navigation controls. Each theme is light-based or dark-based, and Markdown elements and Mermaid diagrams SHALL use the matching light or dark styling.

#### Scenario: Dark-based theme

- **WHEN** a deck sets `theme: gruvbox-dark` and contains a table, a code block, and a Mermaid diagram
- **THEN** the table, the code block with its syntax colors, and the diagram all use dark styling consistent with the Gruvbox palette

#### Scenario: Light-based theme

- **WHEN** a deck sets `theme: solarized-light`
- **THEN** Markdown elements and Mermaid diagrams use light styling

### Requirement: Default theme preserves the current look

The `default` theme SHALL render exactly the colors Presentomatic renders today, including code blocks and navigation.

#### Scenario: Existing deck unchanged

- **WHEN** a deck without front matter is rendered after this change
- **THEN** every element has the same colors as before this change

### Requirement: Theme colors are overridable

Theme colors SHALL be exposed as documented CSS custom properties. A presentation CSS file that sets one on `:root` MUST take precedence over every built-in theme, including for Mermaid diagrams drawn in the theme's colors.

#### Scenario: User CSS overrides a theme

- **WHEN** a deck sets `theme: dark` and a loaded CSS file sets `--title-slide-bg` on `:root`
- **THEN** the title slide background uses the value from the CSS file

#### Scenario: User CSS override applies to Mermaid diagrams

- **WHEN** a deck sets `theme: nord`, contains a Mermaid diagram, and a loaded CSS file sets `--normal-slide-fg` on `:root`
- **THEN** the diagram's text and lines use the value from the CSS file instead of the Nord value

### Requirement: Theme applied before slides are shown

A deck's theme SHALL be fully applied, including code and Markdown styles, before its first slide is visible.

#### Scenario: No flash of default colors

- **WHEN** a deck with `theme: tokyo-night` is opened, or exported with `presentomatic pdf`
- **THEN** no slide is ever visible or captured with non-Tokyo-Night colors

### Requirement: Animations setting

When `animations` is `false`, the deck SHALL be shown without slide entrance animations, and lists marked `animate-li` SHALL be shown fully instead of item by item. When `animations` is `true` or omitted, current behavior SHALL apply.

#### Scenario: Animations disabled in front matter

- **WHEN** a deck sets `animations: false` and a slide has `<!-- {"animate-li": true} -->`
- **THEN** slides appear without entrance animation and all list items on that slide are visible immediately

### Requirement: URL parameter overrides animations

The `no-animations` URL parameter SHALL disable animations whatever the front matter says.

#### Scenario: URL forces animations off

- **WHEN** a deck sets `animations: true` and is opened with `?no-animations`
- **THEN** the deck is shown without animations

### Requirement: CSS file selection

When `include_css_files` is present, the deck SHALL load only the listed CSS files from the presentation directory, in the listed order. A listed name that is not a `.css` file in the presentation directory SHALL be skipped with a browser console warning and an on-screen configuration notice naming the file. An empty list SHALL load no presentation-directory CSS.

#### Scenario: Subset of CSS files

- **WHEN** the directory contains `a.css`, `b.css`, and `c.css`, and a deck sets `include_css_files: [c.css, a.css]`
- **THEN** the deck loads `c.css` then `a.css`, and does not load `b.css`

#### Scenario: Missing CSS file listed

- **WHEN** a deck sets `include_css_files: [missing.css]` and the directory has no `missing.css`
- **THEN** no stylesheet is loaded for that entry and a warning naming `missing.css` is written to the browser console

#### Scenario: Missing CSS file is shown on screen

- **WHEN** a deck sets `include_css_files: [brand.css, missing.css]` and the directory has `brand.css` but no `missing.css`
- **THEN** the deck's slides are shown with `brand.css` loaded, and a configuration notice is visible that names `missing.css`

#### Scenario: Empty list

- **WHEN** a deck sets `include_css_files: []`
- **THEN** no CSS files from the presentation directory are loaded for that deck

### Requirement: Configuration is per deck

The configuration from one Markdown file's front matter SHALL apply only to that file's presentation. It MUST NOT affect other Markdown files in the same directory.

#### Scenario: Switching decks

- **WHEN** `a.md` sets `theme: dark`, `b.md` has no front matter, and the user switches from `a.md` to `b.md`
- **THEN** `b.md` is shown with the `default` theme

### Requirement: Invalid front matter is reported

If the front-matter block is not valid YAML, is not a key/value mapping, or gives a supported key a value of the wrong type, the deck SHALL show an error message naming the problem instead of its slides. Unsupported keys SHALL be ignored with a browser console warning.

#### Scenario: Wrong value type

- **WHEN** a deck's front matter sets `animations: "maybe"`
- **THEN** an error message stating that `animations` must be a boolean is shown instead of the slides

#### Scenario: YAML syntax error

- **WHEN** a deck's front matter contains `include_css_files: [a.css`
- **THEN** an error message describing the front-matter parse error is shown instead of the slides

#### Scenario: Unsupported key

- **WHEN** a deck's front matter sets `theme: dark` and `transition: fade`
- **THEN** the deck renders with the dark theme and a warning naming `transition` is written to the browser console

### Requirement: PDF export ignores front matter

The `pdf` command SHALL export exactly one page per slide for decks with front matter. The front-matter block MUST NOT add pages.

#### Scenario: PDF of a deck with front matter

- **WHEN** `presentomatic pdf` exports a deck that has a front-matter block and three slides
- **THEN** the resulting PDF has exactly three pages

### Requirement: Configuration notice

Front-matter problems that do not stop the deck from rendering (an unknown theme, a missing CSS file) SHALL be shown in one non-blocking notice over the slides, one line per problem. The notice MUST NOT hide slide navigation, and the user SHALL be able to dismiss it. Unknown front-matter keys SHALL NOT produce a notice.

#### Scenario: Several problems in one notice

- **WHEN** a deck sets `theme: neon` and `include_css_files: [missing.css]`, and `missing.css` does not exist
- **THEN** a single notice is shown containing one line about `neon` and one line about `missing.css`

#### Scenario: Notice can be dismissed

- **WHEN** the configuration notice is visible and the user activates its close control
- **THEN** the notice disappears and the slides remain shown

#### Scenario: Navigation still works while the notice is visible

- **WHEN** the configuration notice is visible and the user presses the right-arrow key
- **THEN** the presentation advances to the next slide

#### Scenario: No notice for a valid deck

- **WHEN** a deck has valid front matter, or none, and every listed CSS file exists
- **THEN** no configuration notice is shown

#### Scenario: Unknown key gives no notice

- **WHEN** a deck's front matter sets `transition: fade` and nothing else is wrong
- **THEN** no configuration notice is shown, and a warning naming `transition` is written to the browser console

### Requirement: Configuration notice excluded from PDF export

The configuration notice SHALL NOT be shown when the deck is opened with the `no-animations` URL parameter, so it never appears in a `presentomatic pdf` export.

#### Scenario: PDF export of a deck with a configuration problem

- **WHEN** `presentomatic pdf` exports a deck that sets `theme: neon`
- **THEN** no page of the PDF shows the configuration notice
