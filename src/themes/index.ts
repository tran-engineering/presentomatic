// Built-in themes: every `src/themes/<name>.scss` file that does not start with `_`.
// The file name is the theme name. Files starting with `_` are shared partials.
//
// Vite resolves this glob when it builds or serves the app (on the user's machine,
// since `src/` ships as source), and turns each theme into a lazily loaded chunk
// holding its compiled CSS as a string.

const themeLoaders = import.meta.glob<string>('./[!_]*.scss', {
  query: '?inline',
  import: 'default'
});

const loaders: Record<string, () => Promise<string>> = Object.fromEntries(
  Object.entries(themeLoaders).map(([path, load]) => [path.slice(2, -'.scss'.length), load])
);

/** Names of the built-in themes: `default` first, then the others alphabetically. */
export const THEME_NAMES: readonly string[] = Object.freeze(
  Object.keys(loaders).sort((a, b) =>
    a === 'default' ? -1 : b === 'default' ? 1 : a.localeCompare(b)
  )
);

/** Whether `name` is a built-in theme. Own keys only, so "constructor" etc. are not themes. */
export function isThemeName(name: string): boolean {
  return Object.hasOwn(loaders, name);
}

/** Loads a built-in theme's compiled CSS. */
export function loadThemeCss(name: string): Promise<string> {
  if (!isThemeName(name)) {
    return Promise.reject(new Error(`Unknown theme "${name}"`));
  }
  return loaders[name]();
}
