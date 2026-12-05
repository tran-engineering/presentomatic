---
theme: nord
---

# Deck Configuration

This file uses the **nord** theme, set in its front matter

---

## Front matter

Put settings between two `---` lines at the very top of a Markdown file:

```yaml
theme: nord
animations: false
include_css_files: [brand.css]
```

The block is never shown as a slide, and it only affects the file it is in.

---

## Settings

| Key                 | Default           | Effect                                      |
| ------------------- | ----------------- | ------------------------------------------- |
| `theme`             | `default`         | One of the built-in color themes            |
| `animations`        | `true`            | `false` turns off slide and list animations |
| `include_css_files` | every `.css` file | Load only these CSS files, in this order    |

Mistakes show an error page, or a notice for an unknown theme or a missing CSS file, so typos are easy to spot.

---

## Built-in themes

| Light             | Dark                             |
| ----------------- | -------------------------------- |
| `default`         | `dark`                           |
| `solarized-light` | `solarized-dark`                 |
| `gruvbox-light`   | `gruvbox-dark`                   |
| `rose-pine-dawn`  | `rose-pine`                      |
|                   | `nord`, `dracula`, `tokyo-night` |
|                   | `catppuccin-mocha`               |

> Themes change colors only. Fonts and layout stay the same.

---

## Everything follows the theme

```javascript
const theme = 'nord';
console.log(`Code, tables and diagrams use ${theme}`);
```

```mermaid
flowchart LR
  A[Front matter] --> B[Theme] --> C[Slides]
```
