# presentation-progress Specification

## Purpose

Shows the audience, during a normal presentation, how far through the deck the current slide is, using a small bar that stays out of the way of the slide content.

## Requirements

### Requirement: Progress bar reflects the current slide

In normal presentation mode, a thin progress bar SHALL be shown along the bottom edge of the viewport. Its filled length SHALL be `n / N` of the viewport width, where `n` is the 1-based number of the current slide and `N` is the number of slides in the deck.

#### Scenario: First slide of a four-slide deck

- **WHEN** a deck with 4 slides is shown at slide 1
- **THEN** the progress bar is filled to 25%

#### Scenario: Last slide

- **WHEN** a deck with 4 slides is shown at slide 4
- **THEN** the progress bar is filled to 100%

#### Scenario: Single-slide deck

- **WHEN** a deck with exactly 1 slide is shown
- **THEN** the progress bar is filled to 100%

#### Scenario: Deck opened at a slide from the URL hash

- **WHEN** a deck with 4 slides is opened with `#3`
- **THEN** the progress bar is filled to 75%

### Requirement: Progress bar follows navigation

The progress bar SHALL update whenever the current slide changes, however the change was made: keyboard, navigation buttons, Home/End, or an edited URL hash.

#### Scenario: Advancing a slide

- **WHEN** a deck with 4 slides is at slide 1 and the presenter moves to the next slide
- **THEN** the progress bar is filled to 50%

#### Scenario: Jumping to the end

- **WHEN** a deck with 4 slides is at slide 1 and the presenter presses End
- **THEN** the progress bar is filled to 100%

### Requirement: Progress bar only in normal presentation mode

The progress bar MUST NOT be rendered when the URL contains `?no-animations`, which PDF export uses, so it never appears in an exported PDF. It MUST NOT be rendered while the deck shows an error instead of slides.

#### Scenario: PDF export mode

- **WHEN** a deck is opened with `?no-animations`
- **THEN** no progress bar is present in the page

#### Scenario: Deck animations off in the front matter

- **WHEN** a deck's front matter sets `animations: false` and the URL has no `?no-animations`
- **THEN** the progress bar is shown

#### Scenario: Error panel

- **WHEN** a deck has invalid front matter and the error panel is shown
- **THEN** no progress bar is present in the page

### Requirement: Progress bar does not obstruct the presentation

The progress bar SHALL NOT take pointer input, so clicks and mouse movement near the bottom edge still reach the slide-navigation area beneath it. It SHALL be exposed to assistive technology as a progress indicator, with the current slide number and the slide count.

#### Scenario: Hovering the bottom edge

- **WHEN** the presenter moves the mouse over the bottom edge where the bar is drawn
- **THEN** the slide-navigation controls fade in as they do without the bar

#### Scenario: Accessible progress value

- **WHEN** a deck with 4 slides is shown at slide 2
- **THEN** the bar is exposed as a progress indicator with value 2 out of a maximum of 4

### Requirement: Progress bar color follows the theme

The progress bar SHALL take its color from the active theme by default, and a deck's own CSS SHALL be able to change its color or hide it.

#### Scenario: Deck overrides the color

- **WHEN** a deck's CSS sets the `--progress-bar` variable on `:root`
- **THEN** the progress bar is drawn in that color

#### Scenario: Theme default

- **WHEN** a deck uses a built-in theme and sets no `--progress-bar` variable
- **THEN** the progress bar is drawn in that theme's highlight color for the selected slide in the navigation

### Requirement: Progress bar respects disabled animations

When animations are disabled (by the front matter), the progress bar SHALL change its filled length immediately on navigation. Otherwise the change SHALL animate smoothly over no more than 300 ms.

#### Scenario: Animations disabled

- **WHEN** a deck with `animations: false` moves from slide 1 to slide 2 of 4
- **THEN** the progress bar shows 50% with no transition
