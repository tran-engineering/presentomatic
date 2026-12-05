import { describe, expect, it } from 'vitest';
import { computedThemeVariables, mermaidThemeConfig, type ReadThemeVariable } from './variables';

const readVars =
  (vars: Record<string, string>): ReadThemeVariable =>
  (name) =>
    vars[name] ?? '';

const nord = {
  'pm-base': 'dark',
  'title-slide-bg': '#3b4252',
  'normal-slide-bg': '#2e3440',
  'normal-slide-fg': '#d8dee9',
  'normal-slide-link': '#88c0d0',
  'code-bg': '#3b4252'
};

describe('mermaidThemeConfig', () => {
  it("returns null for a theme that keeps Mermaid's own diagram themes", () => {
    expect(mermaidThemeConfig(readVars({ 'pm-base': 'light', 'pm-mermaid': 'native' }))).toBeNull();
  });

  it("draws diagrams in the theme's colors", () => {
    expect(mermaidThemeConfig(readVars(nord))).toEqual({
      theme: 'base',
      themeVariables: {
        darkMode: true,
        background: '#2e3440',
        primaryColor: '#3b4252',
        primaryTextColor: '#d8dee9',
        primaryBorderColor: '#88c0d0',
        secondaryColor: '#3b4252',
        tertiaryColor: '#2e3440',
        lineColor: '#d8dee9',
        edgeLabelBackground: '#2e3440',
        textColor: '#d8dee9'
      }
    });
  });

  it('uses light mode for light themes', () => {
    expect(
      mermaidThemeConfig(readVars({ ...nord, 'pm-base': 'light' }))?.themeVariables
    ).toMatchObject({ darkMode: false });
  });

  it("follows a presentation's override of a theme variable", () => {
    const config = mermaidThemeConfig(readVars({ ...nord, 'normal-slide-fg': '#ff00ff' }));
    expect(config?.themeVariables).toMatchObject({
      primaryTextColor: '#ff00ff',
      lineColor: '#ff00ff',
      textColor: '#ff00ff'
    });
  });
});

describe('computedThemeVariables', () => {
  it('reads custom properties in effect on an element, trimmed', () => {
    const element = document.createElement('div');
    element.style.setProperty('--normal-slide-fg', ' #ff00ff ');
    document.body.appendChild(element);
    try {
      expect(computedThemeVariables(element)('normal-slide-fg')).toBe('#ff00ff');
      expect(computedThemeVariables(element)('not-set')).toBe('');
    } finally {
      element.remove();
    }
  });
});
