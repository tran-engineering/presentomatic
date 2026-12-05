# Spec Delta

## MODIFIED Requirements

### Requirement: Theme colors are overridable

Theme colors SHALL be exposed as documented CSS custom properties. A presentation CSS file that sets one on `:root` MUST take precedence over every built-in theme, including for Mermaid diagrams drawn in the theme's colors.

#### Scenario: User CSS overrides a theme

- **WHEN** a deck sets `theme: dark` and a loaded CSS file sets `--title-slide-bg` on `:root`
- **THEN** the title slide background uses the value from the CSS file

#### Scenario: User CSS override applies to Mermaid diagrams

- **WHEN** a deck sets `theme: nord`, contains a Mermaid diagram, and a loaded CSS file sets `--normal-slide-fg` on `:root`
- **THEN** the diagram's text and lines use the value from the CSS file instead of the Nord value
