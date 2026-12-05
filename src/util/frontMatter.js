// @ts-check
// Per-deck configuration from a YAML front-matter block at the top of a
// Markdown file. Plain JS (with JSDoc types) so it can be imported both by the
// Svelte app and by the Node CLI (`presentomatic.js`), which has no build step.
// Must not import anything browser-only.
import { load, YAMLException } from 'js-yaml';

/** Front-matter keys Presentomatic understands. */
export const SUPPORTED_KEYS = Object.freeze(['theme', 'animations', 'include_css_files']);

/** Names of the built-in themes. Must match the keys of `src/themes/palettes.ts`. */
export const THEME_NAMES = Object.freeze([
  'default',
  'dark',
  'solarized-light',
  'solarized-dark',
  'nord',
  'dracula',
  'gruvbox-light',
  'gruvbox-dark',
  'tokyo-night',
  'rose-pine',
  'rose-pine-dawn',
  'catppuccin-mocha'
]);

/**
 * @typedef {object} PresentationConfig
 * @property {string} theme Built-in theme name.
 * @property {boolean} animations `false` disables slide and list animations.
 * @property {string[] | null} include_css_files CSS files to load, in order;
 *   `null` means "every .css file in the presentation directory".
 */

/**
 * @typedef {object} FrontMatterResult
 * @property {PresentationConfig} config Resolved config, defaults applied.
 * @property {string} body The Markdown with the front-matter block removed.
 * @property {boolean} hasFrontMatter Whether a front-matter block was found.
 * @property {string[]} errors Problems that prevent rendering the deck.
 * @property {string[]} warnings Problems that are ignored (logged to the console only).
 * @property {string[]} notices Problems that are ignored but that the author should
 *   see: logged to the console and shown on screen over the slides.
 */

/** @type {Readonly<PresentationConfig>} */
export const DEFAULT_CONFIG = Object.freeze({
  theme: 'default',
  animations: true,
  include_css_files: null
});

// First line `---`, then the block, then the first line that is exactly `---`.
const BLOCK = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const HAS_SUPPORTED_KEY = new RegExp(`^(?:${SUPPORTED_KEYS.join('|')})[ \\t]*:`, 'm');

/**
 * Splits a Markdown file into its front-matter config and its slide content.
 *
 * A leading `---` block only counts as front matter if one of its lines starts
 * with a supported key followed by `:`. Anything else is left untouched, so
 * decks that start with a `---` slide separator keep working.
 *
 * @param {string} markdown
 * @returns {FrontMatterResult}
 */
export function parseFrontMatter(markdown) {
  /** @type {PresentationConfig} */
  const config = { ...DEFAULT_CONFIG };
  /** @type {string[]} */
  const errors = [];
  /** @type {string[]} */
  const warnings = [];
  /** @type {string[]} */
  const notices = [];

  const match = BLOCK.exec(markdown);
  if (!match || !HAS_SUPPORTED_KEY.test(match[1])) {
    return { config, body: markdown, hasFrontMatter: false, errors, warnings, notices };
  }
  const body = markdown.slice(match[0].length);
  const result = { config, body, hasFrontMatter: true, errors, warnings, notices };

  /** @type {unknown} */
  let data;
  try {
    data = load(match[1]);
  } catch (e) {
    if (!(e instanceof YAMLException)) throw e;
    // The block starts on line 2 of the file; `mark.line` is 0-based.
    const line = e.mark ? ` (line ${e.mark.line + 2})` : '';
    errors.push(`Front matter is not valid YAML${line}: ${e.reason ?? e.message}`);
    return result;
  }

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    errors.push('Front matter must be a list of "key: value" lines.');
    return result;
  }

  const entries = /** @type {Record<string, unknown>} */ (data);
  for (const key of Object.keys(entries)) {
    if (!SUPPORTED_KEYS.includes(key)) {
      warnings.push(
        `Unknown front-matter key "${key}" is ignored. Supported keys: ${SUPPORTED_KEYS.join(', ')}.`
      );
    }
  }

  // An empty value (`theme:`) means "not set", same as leaving the key out. An explicit
  // `null` or `~` is reported, since it is more likely a mistake than a request for the default.
  for (const key of SUPPORTED_KEYS) {
    if (entries[key] === null && !isEmptyValue(match[1], key)) {
      errors.push(
        `"${key}" is set to null. Leave the value empty or remove the line to use the default.`
      );
    }
  }
  const { theme, animations, include_css_files } = entries;

  if (theme != null) {
    if (typeof theme !== 'string') {
      errors.push('"theme" must be a theme name, for example: theme: nord');
    } else if (!THEME_NAMES.includes(theme)) {
      notices.push(
        `Unknown theme "${theme}", using "default". Available themes: ${THEME_NAMES.join(', ')}.`
      );
    } else {
      config.theme = theme;
    }
  }

  if (animations != null) {
    if (typeof animations !== 'boolean') {
      errors.push(`"animations" must be true or false, not ${describeValue(animations)}.`);
    } else {
      config.animations = animations;
    }
  }

  if (include_css_files != null) {
    if (
      !Array.isArray(include_css_files) ||
      !include_css_files.every((file) => typeof file === 'string')
    ) {
      errors.push(
        '"include_css_files" must be a list of file names, for example: include_css_files: [brand.css]'
      );
    } else {
      config.include_css_files = include_css_files;
    }
  }

  return result;
}

/**
 * Whether `key` is written with nothing after the colon (`key:` or `key:  # comment`).
 *
 * @param {string} block The front-matter block's text.
 * @param {string} key
 */
function isEmptyValue(block, key) {
  return new RegExp(`^${key}[ \\t]*:[ \\t]*(?:#.*)?$`, 'm').test(block);
}

/**
 * Describes a YAML value for an error message. Never serializes containers, which
 * can be cyclic through YAML aliases (`animations: &a [*a]`).
 *
 * @param {unknown} value
 */
function describeValue(value) {
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return 'a list';
  if (value !== null && typeof value === 'object') return 'a mapping';
  return String(value);
}

/**
 * Picks the presentation-directory CSS files a deck loads.
 *
 * @param {string[] | null} include The deck's `include_css_files`, or `null` if not set.
 * @param {readonly string[]} available Every `.css` file in the presentation directory.
 * @returns {{ files: string[], warnings: string[] }} Files in load order, plus
 *   warnings for listed names that are not in `available`.
 */
export function resolveCssFiles(include, available) {
  if (include === null) return { files: [...available], warnings: [] };
  /** @type {string[]} */
  const files = [];
  /** @type {string[]} */
  const warnings = [];
  for (const name of include) {
    if (!available.includes(name)) {
      warnings.push(
        `"${name}" in include_css_files is not a .css file in the presentation directory, so it is skipped.`
      );
    } else if (!files.includes(name)) {
      files.push(name);
    }
  }
  return { files, warnings };
}
