# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
