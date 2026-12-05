import { isThemeName, loadThemeCss } from './index';

const STYLE_ELEMENT_ID = 'presentomatic-theme';

/**
 * Applies a built-in theme: loads its stylesheet (colors, Markdown and code styles)
 * into one `<style>` element and marks the document with its name. Resolves once the
 * styles are in place, so callers can wait before showing slides. Unknown names fall
 * back to `default` (front-matter parsing has already reported them).
 *
 * @returns The name of the theme that was applied.
 */
export async function applyTheme(name: string): Promise<string> {
  const themeName = isThemeName(name) ? name : 'default';
  const css = await loadThemeCss(themeName);

  let style = document.getElementById(STYLE_ELEMENT_ID);
  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ELEMENT_ID;
    document.head.appendChild(style);
  }
  style.textContent = css;
  document.documentElement.dataset.theme = themeName;

  return themeName;
}
