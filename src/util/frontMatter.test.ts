import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, parseFrontMatter as parseWithThemes } from './frontMatter.js';
import { THEME_NAMES } from '../themes/index';

const parseFrontMatter = (markdown: string) => parseWithThemes(markdown, THEME_NAMES);

describe('parseFrontMatter', () => {
  describe('detection', () => {
    it('leaves a file without front matter unchanged and uses the defaults', () => {
      const md = '# Title\n\n---\n\n## Slide 2';
      const result = parseFrontMatter(md);
      expect(result.hasFrontMatter).toBe(false);
      expect(result.body).toBe(md);
      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
      expect(result.notices).toEqual([]);
    });

    it('leaves a leading --- block without supported keys alone', () => {
      const md = '---\n# Title\n---\n## Slide 2';
      const result = parseFrontMatter(md);
      expect(result.hasFrontMatter).toBe(false);
      expect(result.body).toBe(md);
    });

    it('does not treat "key: value" text in a leading block as front matter unless the key is supported', () => {
      const md = '---\nNote: this is a slide\n---\n## Slide 2';
      expect(parseFrontMatter(md).body).toBe(md);
    });

    it('ignores a front-matter-like block that is not on the first line', () => {
      const md = '# Title\n---\ntheme: dark\n---\n## Slide 3';
      const result = parseFrontMatter(md);
      expect(result.hasFrontMatter).toBe(false);
      expect(result.body).toBe(md);
      expect(result.config.theme).toBe('default');
    });

    it('requires a closing --- line', () => {
      const md = '---\ntheme: dark\n# Title';
      expect(parseFrontMatter(md).hasFrontMatter).toBe(false);
    });

    it('removes the block, including its closing delimiter, from the body', () => {
      const result = parseFrontMatter('---\ntheme: dark\n---\n# Title\n---\n## Slide 2');
      expect(result.hasFrontMatter).toBe(true);
      expect(result.body).toBe('# Title\n---\n## Slide 2');
    });

    it('handles Windows line endings and a byte order mark', () => {
      const result = parseFrontMatter('﻿---\r\ntheme: dark\r\n---\r\n# Title');
      expect(result.hasFrontMatter).toBe(true);
      expect(result.config.theme).toBe('dark');
      expect(result.body).toBe('# Title');
    });
  });

  describe('keys', () => {
    it('parses all supported keys', () => {
      const result = parseFrontMatter(
        '---\ntheme: nord\nanimations: false\ninclude_css_files: [brand.css, extra.css]\n---\n# Hi'
      );
      expect(result.errors).toEqual([]);
      expect(result.config).toEqual({
        theme: 'nord',
        animations: false,
        include_css_files: ['brand.css', 'extra.css']
      });
    });

    it('accepts a block-style YAML list', () => {
      const result = parseFrontMatter('---\ninclude_css_files:\n  - a.css\n  - b.css\n---\n# Hi');
      expect(result.config.include_css_files).toEqual(['a.css', 'b.css']);
    });

    it('accepts an empty list', () => {
      const result = parseFrontMatter('---\ninclude_css_files: []\n---\n# Hi');
      expect(result.config.include_css_files).toEqual([]);
    });

    it('applies defaults for keys that are left out', () => {
      const result = parseFrontMatter('---\nanimations: false\n---\n# Hi');
      expect(result.config).toEqual({ ...DEFAULT_CONFIG, animations: false });
    });

    it('treats an empty value as not set', () => {
      const result = parseFrontMatter('---\ntheme:\ninclude_css_files:\n---\n# Hi');
      expect(result.errors).toEqual([]);
      expect(result.config).toEqual(DEFAULT_CONFIG);
    });

    it('accepts every built-in theme name', () => {
      for (const theme of THEME_NAMES) {
        expect(parseFrontMatter(`---\ntheme: ${theme}\n---\n# Hi`).config.theme).toBe(theme);
      }
    });
  });

  describe('errors', () => {
    it('reports a non-boolean animations value', () => {
      const result = parseFrontMatter('---\nanimations: "maybe"\n---\n# Hi');
      expect(result.errors).toEqual(['"animations" must be true or false, not "maybe".']);
      expect(result.config.animations).toBe(true);
    });

    it('reports yes/no, which YAML 1.2 reads as strings', () => {
      const result = parseFrontMatter('---\nanimations: no\n---\n# Hi');
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain('"animations" must be true or false');
    });

    it('reports a non-string theme', () => {
      const result = parseFrontMatter('---\ntheme: 42\n---\n# Hi');
      expect(result.errors).toEqual(['"theme" must be a theme name, for example: theme: nord']);
    });

    it('reports include_css_files that is not a list of strings', () => {
      for (const value of ['brand.css', '[1, 2]', '{a: b}']) {
        const result = parseFrontMatter(`---\ninclude_css_files: ${value}\n---\n# Hi`);
        expect(result.errors, value).toHaveLength(1);
        expect(result.errors[0]).toContain('"include_css_files" must be a list of file names');
      }
    });

    it('reports a YAML syntax error with its line number in the file', () => {
      const result = parseFrontMatter('---\ntheme: dark\ninclude_css_files: [a.css\n---\n# Hi');
      expect(result.hasFrontMatter).toBe(true);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toMatch(/^Front matter is not valid YAML \(line \d+\): /);
      expect(result.body).toBe('# Hi');
    });

    it('reports a block that is not a key/value mapping', () => {
      // A block scalar: YAML reads the whole block as one string.
      const result = parseFrontMatter('---\n|\ntheme: dark\n---\n# Hi');
      expect(result.hasFrontMatter).toBe(true);
      expect(result.errors).toEqual(['Front matter must be a list of "key: value" lines.']);
    });

    it('does not treat a YAML list item as a supported key', () => {
      const md = '---\n- theme: dark\n---\n# Hi';
      expect(parseFrontMatter(md).hasFrontMatter).toBe(false);
    });

    it('rejects YAML tags that would execute code', () => {
      const result = parseFrontMatter('---\ntheme: !!js/function "() => 1"\n---\n# Hi');
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toMatch(/^Front matter is not valid YAML/);
    });
  });

  describe('null values', () => {
    it.each(['theme: null', 'animations: ~', 'include_css_files: null', 'theme: Null'])(
      'reports an explicit null (%s)',
      (line) => {
        const result = parseFrontMatter(`---\n${line}\n---\n# Hi`);
        expect(result.errors).toHaveLength(1);
        expect(result.errors[0]).toMatch(
          /is set to null\. Leave the value empty or remove the line/
        );
        expect(result.config).toEqual(DEFAULT_CONFIG);
      }
    );

    it('treats an empty value with a comment as not set', () => {
      const result = parseFrontMatter('---\ntheme:   # decide later\n---\n# Hi');
      expect(result.errors).toEqual([]);
      expect(result.config.theme).toBe('default');
    });
  });

  describe('unusual values', () => {
    it('reports a cyclic YAML alias without crashing', () => {
      const result = parseFrontMatter('---\nanimations: &a [*a]\n---\n# Hi');
      expect(result.errors).toEqual(['"animations" must be true or false, not a list.']);
    });

    it('describes mappings and numbers in the error', () => {
      expect(parseFrontMatter('---\nanimations: {a: 1}\n---\n#').errors[0]).toContain(
        'not a mapping'
      );
      expect(parseFrontMatter('---\nanimations: 3\n---\n#').errors[0]).toContain('not 3');
    });
  });

  describe('warnings', () => {
    it('warns about unknown keys and still applies the known ones', () => {
      const result = parseFrontMatter('---\ntheme: dark\ntransition: fade\n---\n# Hi');
      expect(result.errors).toEqual([]);
      expect(result.config.theme).toBe('dark');
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain('"transition"');
      expect(result.notices).toEqual([]);
    });
  });

  describe('notices', () => {
    it('reports an unknown theme name as a notice listing every built-in theme', () => {
      const result = parseFrontMatter('---\ntheme: neon\n---\n# Hi');
      expect(result.errors).toEqual([]);
      expect(result.config.theme).toBe('default');
      expect(result.warnings).toEqual([]);
      expect(result.notices).toHaveLength(1);
      expect(result.notices[0]).toContain('"neon"');
      for (const name of THEME_NAMES) {
        expect(result.notices[0]).toContain(name);
      }
    });

    it('has no notices for valid front matter', () => {
      const result = parseFrontMatter(
        '---\ntheme: nord\nanimations: false\ninclude_css_files: [a.css]\n---\n# Hi'
      );
      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
      expect(result.notices).toEqual([]);
    });
  });
});
