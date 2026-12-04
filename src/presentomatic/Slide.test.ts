import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor } from '@testing-library/svelte';
import Slide from './Slide.svelte';
import { PALETTES, mermaidThemeConfig } from '../themes/palettes';

const mermaid = vi.hoisted(() => ({
  initialize: vi.fn(),
  run: vi.fn(() => Promise.resolve())
}));
vi.mock('mermaid', () => ({ default: mermaid }));

const diagramSlide = {
  page: 0,
  isTitleSlide: false,
  title: 'Diagram',
  html: '<section><h2>Diagram</h2><pre mermaid>graph TD; A-->B</pre></section>',
  options: { 'animate-li': false }
};

function renderSlide(mermaidTheme?: ReturnType<typeof mermaidThemeConfig>) {
  return render(Slide, {
    props: {
      slide: diagramSlide,
      disableAnimations: true,
      nextSlide: () => {},
      previousSlide: () => {},
      ...(mermaidTheme !== undefined ? { mermaidTheme } : {})
    }
  });
}

describe('Slide Mermaid theme', () => {
  beforeEach(() => {
    mermaid.initialize.mockClear();
    mermaid.run.mockClear();
  });

  it("draws diagrams in the theme's colors", async () => {
    const config = mermaidThemeConfig(PALETTES.nord);
    renderSlide(config);
    await waitFor(() => expect(mermaid.run).toHaveBeenCalled());
    expect(mermaid.initialize).toHaveBeenCalledWith({ startOnLoad: false, ...config });
    expect(mermaid.initialize.mock.invocationCallOrder[0]).toBeLessThan(
      mermaid.run.mock.invocationCallOrder[0]
    );
  });

  it("keeps Mermaid's own defaults for the default theme", async () => {
    renderSlide(mermaidThemeConfig(PALETTES.default));
    await waitFor(() => expect(mermaid.run).toHaveBeenCalled());
    expect(mermaid.initialize).not.toHaveBeenCalled();
  });

  it('keeps Mermaid defaults when no theme config is passed', async () => {
    renderSlide();
    await waitFor(() => expect(mermaid.run).toHaveBeenCalled());
    expect(mermaid.initialize).not.toHaveBeenCalled();
  });
});
