import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor, fireEvent } from '@testing-library/svelte';
import Slide from './Slide.svelte';
import { mermaidThemeConfig, type ReadThemeVariable } from '../themes/variables';

// Theme variables as a theme file would set them. jsdom can't compute CSS custom
// properties from stylesheets, so tests pass a reader instead of getComputedStyle.
const readVars =
  (vars: Record<string, string>): ReadThemeVariable =>
  (name) =>
    vars[name] ?? '';
const nordVars = readVars({
  'pm-base': 'dark',
  'normal-slide-bg': '#2e3440',
  'normal-slide-fg': '#d8dee9',
  'normal-slide-link': '#88c0d0',
  'title-slide-bg': '#3b4252',
  'code-bg': '#3b4252'
});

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
    const config = mermaidThemeConfig(nordVars);
    renderSlide(config);
    await waitFor(() => expect(mermaid.run).toHaveBeenCalled());
    expect(mermaid.initialize).toHaveBeenCalledWith({ startOnLoad: false, ...config });
    expect(mermaid.initialize.mock.invocationCallOrder[0]).toBeLessThan(
      mermaid.run.mock.invocationCallOrder[0]
    );
  });

  it("keeps Mermaid's own defaults for the default theme", async () => {
    renderSlide(mermaidThemeConfig(readVars({ 'pm-base': 'light', 'pm-mermaid': 'native' })));
    await waitFor(() => expect(mermaid.run).toHaveBeenCalled());
    expect(mermaid.initialize).not.toHaveBeenCalled();
  });

  it('keeps Mermaid defaults when no theme config is passed', async () => {
    renderSlide();
    await waitFor(() => expect(mermaid.run).toHaveBeenCalled());
    expect(mermaid.initialize).not.toHaveBeenCalled();
  });
});

describe('Slide list reveals', () => {
  const listSlide = {
    page: 1,
    isTitleSlide: false,
    title: 'List',
    html: '<section><h2>List</h2><ul><li>One</li><li>Two</li></ul></section>',
    options: { 'animate-li': true }
  };

  function renderList(disableAnimations: boolean) {
    const nextSlide = vi.fn();
    const previousSlide = vi.fn();
    const { container } = render(Slide, {
      props: { slide: listSlide, disableAnimations, nextSlide, previousSlide }
    });
    return { container, nextSlide, previousSlide };
  }

  it('with animations off, arrow keys change slides and never hide list items', async () => {
    const { container, nextSlide, previousSlide } = renderList(true);

    await fireEvent.keyDown(window, { code: 'ArrowLeft' });
    expect(previousSlide).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('li.hidden')).toHaveLength(0);

    await fireEvent.keyDown(window, { code: 'ArrowRight' });
    expect(nextSlide).toHaveBeenCalledTimes(1);
  });

  it('with animations on, ArrowRight reveals hidden items before changing slides', async () => {
    const { container, nextSlide } = renderList(false);
    await waitFor(() => expect(container.querySelectorAll('li.hidden')).toHaveLength(2));

    await fireEvent.keyDown(window, { code: 'ArrowRight' });
    expect(container.querySelectorAll('li.hidden')).toHaveLength(1);
    expect(nextSlide).not.toHaveBeenCalled();
  });
});

describe('Slide rendering report', () => {
  it('calls onrendered once its diagrams are drawn', async () => {
    let finishDiagram!: () => void;
    mermaid.run.mockImplementationOnce(() => new Promise<void>((r) => (finishDiagram = r)));
    const onrendered = vi.fn();
    render(Slide, {
      props: {
        slide: diagramSlide,
        disableAnimations: true,
        nextSlide: () => {},
        previousSlide: () => {},
        onrendered
      }
    });

    await waitFor(() => expect(mermaid.run).toHaveBeenCalled());
    expect(onrendered).not.toHaveBeenCalled();
    finishDiagram();
    await waitFor(() => expect(onrendered).toHaveBeenCalledWith(diagramSlide));
  });

  it('still reports a slide whose diagram fails to render', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mermaid.run.mockImplementationOnce(() => Promise.reject(new Error('Parse error')));
    const onrendered = vi.fn();
    render(Slide, {
      props: {
        slide: diagramSlide,
        disableAnimations: true,
        nextSlide: () => {},
        previousSlide: () => {},
        onrendered
      }
    });

    await waitFor(() => expect(onrendered).toHaveBeenCalledWith(diagramSlide));
  });
});
