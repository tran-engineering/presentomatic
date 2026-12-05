import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/svelte';
import Presentomatic from './Presentomatic.svelte';
import { THEME_NAMES } from './themes/index';

// Lets a test hold applyTheme() open (or make it fail) to check how slides wait for the theme.
const themeGate = vi.hoisted(() => ({
  wait: null as Promise<void> | null,
  fail: null as Error | null
}));
vi.mock('./themes/applyTheme', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./themes/applyTheme')>();
  return {
    applyTheme: vi.fn(async (name: string) => {
      if (themeGate.wait) await themeGate.wait;
      if (themeGate.fail) throw themeGate.fail;
      return actual.applyTheme(name);
    })
  };
});

// jsdom never loads stylesheets, so fire their `load` events ourselves, optionally held
// back by a gate to check that slides wait for the deck's CSS.
const stylesheetGate = vi.hoisted(() => ({ wait: null as Promise<void> | null }));
vi.mock('./util/stylesheets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./util/stylesheets')>();
  return {
    ...actual,
    addStylesheets: (hrefs: string[]) => {
      const result = actual.addStylesheets(hrefs);
      Promise.resolve(stylesheetGate.wait).then(() =>
        result.links.forEach((link) => link.dispatchEvent(new Event('load')))
      );
      return result;
    }
  };
});

const ready = () => document.documentElement.dataset.presentomaticReady;

const mockMarkdown = `# Slide 1
First slide content

---

## Slide 2
Second slide content

---

### Slide 3
Third slide content`;

let markdownToServe = mockMarkdown;

function setLocation(search: string, hash = '') {
  Object.defineProperty(window, 'location', {
    value: { ...window.location, search, hash },
    writable: true
  });
}

function stylesheetHrefs() {
  return [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(
    (link) => link.getAttribute('href')
  );
}

describe('Presentomatic', () => {
  beforeEach(() => {
    markdownToServe = mockMarkdown;
    themeGate.wait = null;
    themeGate.fail = null;
    stylesheetGate.wait = null;
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          text: () => Promise.resolve(markdownToServe)
        })
      )
    );

    // Reset location
    window.location.hash = '';
    Object.defineProperty(window, 'location', {
      value: {
        ...window.location,
        search: '',
        hash: ''
      },
      writable: true
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete document.documentElement.dataset.theme;
  });

  it('renders the component', async () => {
    render(Presentomatic);

    await waitFor(() => {
      expect(screen.getByRole('main')).toBeInTheDocument();
    });
  });

  it('loads and displays the first slide on mount', async () => {
    render(Presentomatic);

    await waitFor(() => {
      expect(screen.getByText('First slide content')).toBeInTheDocument();
    });
  });

  it('fetches the markdown file on mount', async () => {
    render(Presentomatic);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('test.md');
    });
  });

  it('parses markdown into slides', async () => {
    render(Presentomatic);

    await waitFor(() => {
      // First slide should be displayed
      expect(screen.getByText('First slide content')).toBeInTheDocument();
    });
  });

  it('applies title-slide class for slides with h1', async () => {
    render(Presentomatic);

    await waitFor(() => {
      const main = screen.getByRole('main');
      expect(main.querySelector('.slide')).toHaveClass('title-slide');
    });
  });

  it('opens the next presentation file from the file navigation', async () => {
    render(Presentomatic);

    await fireEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(new URLSearchParams(window.location.search).get('f')).toBe('other.md');
  });

  it('navigates to requested page from URL hash', async () => {
    Object.defineProperty(window, 'location', {
      value: {
        ...window.location,
        search: '',
        hash: '#2'
      },
      writable: true
    });

    render(Presentomatic);

    await waitFor(() => {
      expect(screen.getByText('Second slide content')).toBeInTheDocument();
    });
  });

  describe('front matter', () => {
    const withFrontMatter = (frontMatter: string) => `---\n${frontMatter}\n---\n${mockMarkdown}`;

    it('does not render the front matter as a slide', async () => {
      markdownToServe = withFrontMatter('theme: nord');
      const { container } = render(Presentomatic);

      await waitFor(() => {
        expect(screen.getByText('First slide content')).toBeInTheDocument();
      });
      expect(container.querySelectorAll('nav .slides button')).toHaveLength(3);
      expect(screen.queryByText('theme: nord')).not.toBeInTheDocument();
    });

    it('shows an error instead of the slides for invalid front matter', async () => {
      markdownToServe = withFrontMatter('animations: "maybe"');
      const { container } = render(Presentomatic);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Invalid front matter in test.md');
      expect(alert).toHaveTextContent('"animations" must be true or false, not "maybe".');
      expect(container.querySelector('.slide')).toBeNull();
      expect(screen.queryByText('First slide content')).not.toBeInTheDocument();
    });

    describe('animations', () => {
      async function renderedSlide() {
        const { container } = render(Presentomatic);
        await screen.findByText('First slide content');
        return container.querySelector('.slide');
      }

      it('are enabled by default', async () => {
        expect(await renderedSlide()).toHaveAttribute('data-disable-animations', 'false');
      });

      it('are disabled by animations: false', async () => {
        markdownToServe = withFrontMatter('animations: false');
        expect(await renderedSlide()).toHaveAttribute('data-disable-animations', 'true');
      });

      it('stay disabled by ?no-animations even with animations: true', async () => {
        setLocation('?no-animations');
        markdownToServe = withFrontMatter('animations: true');
        expect(await renderedSlide()).toHaveAttribute('data-disable-animations', 'true');
      });
    });

    describe('include_css_files', () => {
      // vitest.config.ts defines CSS_FILES as ['a.css', 'b.css', 'c.css'].
      async function renderAndWait() {
        render(Presentomatic);
        await screen.findByText('First slide content');
      }

      it('loads every CSS file when not set', async () => {
        await renderAndWait();
        expect(stylesheetHrefs()).toEqual(['a.css', 'b.css', 'c.css']);
      });

      it('loads only the listed files, in the listed order', async () => {
        markdownToServe = withFrontMatter('include_css_files: [c.css, a.css]');
        await renderAndWait();
        expect(stylesheetHrefs()).toEqual(['c.css', 'a.css']);
      });

      it('skips and warns about files that do not exist', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        markdownToServe = withFrontMatter('include_css_files: [missing.css, b.css, b.css]');
        await renderAndWait();
        expect(stylesheetHrefs()).toEqual(['b.css']);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('"missing.css"'));
      });

      it('loads no CSS files for an empty list', async () => {
        markdownToServe = withFrontMatter('include_css_files: []');
        await renderAndWait();
        expect(stylesheetHrefs()).toEqual([]);
      });
    });

    describe('theme', () => {
      it('shows no slide until the theme styles are applied', async () => {
        let release!: () => void;
        themeGate.wait = new Promise((resolve) => (release = resolve));
        markdownToServe = withFrontMatter('theme: nord');
        render(Presentomatic);

        await waitFor(() => expect(fetch).toHaveBeenCalled());
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(screen.queryByText('First slide content')).not.toBeInTheDocument();
        expect(document.documentElement.dataset.theme).toBeUndefined();

        release();
        await screen.findByText('First slide content');
        expect(document.documentElement.dataset.theme).toBe('nord');
      });

      it('sets the selected theme on the document', async () => {
        markdownToServe = withFrontMatter('theme: nord');
        render(Presentomatic);
        await screen.findByText('First slide content');
        expect(document.documentElement.dataset.theme).toBe('nord');
      });

      it('falls back to the default theme for an unknown name, with a warning', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        markdownToServe = withFrontMatter('theme: neon');
        render(Presentomatic);
        await screen.findByText('First slide content');
        expect(document.documentElement.dataset.theme).toBe('default');
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('Unknown theme "neon"'));
      });
    });

    describe('configuration notice', () => {
      // vitest.config.ts defines CSS_FILES as ['a.css', 'b.css', 'c.css'].
      beforeEach(() => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
      });

      async function renderDeck(frontMatter: string) {
        markdownToServe = withFrontMatter(frontMatter);
        const result = render(Presentomatic);
        await screen.findByText('First slide content');
        return result;
      }

      it('shows an unknown theme with the list of available themes, alongside the slides', async () => {
        await renderDeck('theme: neon');
        const notice = screen.getByRole('status');
        expect(notice).toHaveTextContent('Front matter in test.md');
        expect(notice).toHaveTextContent('Unknown theme "neon"');
        for (const name of THEME_NAMES) {
          expect(notice).toHaveTextContent(name);
        }
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Unknown theme "neon"'));
      });

      it('shows a missing CSS file and still loads the others', async () => {
        await renderDeck('include_css_files: [b.css, missing.css]');
        expect(stylesheetHrefs()).toEqual(['b.css']);
        expect(screen.getByRole('status')).toHaveTextContent('"missing.css"');
      });

      it('shows several problems in a single notice, one line each', async () => {
        await renderDeck('theme: neon\ninclude_css_files: [missing.css]');
        const notices = screen.getAllByRole('status');
        expect(notices).toHaveLength(1);
        const items = notices[0].querySelectorAll('li');
        expect(items).toHaveLength(2);
        expect(items[0]).toHaveTextContent('"neon"');
        expect(items[1]).toHaveTextContent('"missing.css"');
      });

      it('can be dismissed, leaving the slide shown', async () => {
        await renderDeck('theme: neon');
        await fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(screen.getByText('First slide content')).toBeInTheDocument();
      });

      it('does not block keyboard navigation', async () => {
        await renderDeck('theme: neon');
        expect(screen.getByRole('status')).toBeInTheDocument();
        await fireEvent.keyDown(window, { code: 'ArrowRight' });
        expect(await screen.findByText('Second slide content')).toBeInTheDocument();
        expect(screen.getByRole('status')).toBeInTheDocument();
      });

      it('is not shown for a valid deck', async () => {
        await renderDeck('theme: nord\ninclude_css_files: [a.css]');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
      });

      it('is not shown for unknown keys, which are only logged', async () => {
        await renderDeck('theme: nord\ntransition: fade');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('"transition"'));
      });

      it('is not shown with ?no-animations, so it never appears in a PDF export', async () => {
        setLocation('?no-animations');
        await renderDeck('theme: neon');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
      });

      it('is not shown with the error panel for invalid front matter', async () => {
        markdownToServe = withFrontMatter('theme: neon\nanimations: "maybe"');
        render(Presentomatic);
        await screen.findByRole('alert');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
      });
    });
  });

  describe('progress bar', () => {
    // mockMarkdown has 3 slides.
    async function progressWidth() {
      const bar = await screen.findByRole('progressbar');
      return bar.querySelector<HTMLElement>('.progress-bar-fill')?.style.width;
    }

    function expectWidth(width: number) {
      return waitFor(async () => expect(parseFloat((await progressWidth())!)).toBeCloseTo(width));
    }

    it('shows the first slide of the deck', async () => {
      render(Presentomatic);
      await screen.findByText('First slide content');
      await expectWidth(100 / 3);
      expect(screen.getByRole('progressbar')).toHaveAccessibleName('Slide 1 of 3');
    });

    it('follows the slide requested in the URL hash', async () => {
      setLocation('', '#2');
      render(Presentomatic);
      await screen.findByText('Second slide content');
      await expectWidth(200 / 3);
    });

    it('advances when moving to the next slide', async () => {
      render(Presentomatic);
      await screen.findByText('First slide content');
      // Slide 1 has no list items to reveal, so ArrowRight changes slides.
      await fireEvent.keyDown(window, { code: 'ArrowRight' });
      await screen.findByText('Second slide content');
      await expectWidth(200 / 3);
    });

    it('is full after jumping to the end', async () => {
      render(Presentomatic);
      await screen.findByText('First slide content');
      await fireEvent.keyDown(window, { code: 'End' });
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      await screen.findByText('Third slide content');
      await expectWidth(100);
    });

    it('is not shown with ?no-animations, so it never appears in a PDF export', async () => {
      setLocation('?no-animations');
      render(Presentomatic);
      await screen.findByText('First slide content');
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('is shown, without animating, when the front matter sets animations: false', async () => {
      markdownToServe = `---\nanimations: false\n---\n${mockMarkdown}`;
      render(Presentomatic);
      await screen.findByText('First slide content');
      expect(await screen.findByRole('progressbar')).toHaveAttribute(
        'data-disable-animations',
        'true'
      );
    });

    it('is not shown with the error panel for invalid front matter', async () => {
      markdownToServe = `---\nanimations: "maybe"\n---\n${mockMarkdown}`;
      render(Presentomatic);
      await screen.findByRole('alert');
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });
  });

  describe('readiness for PDF export', () => {
    it('reports the slide count and the rendered slide', async () => {
      render(Presentomatic);
      await waitFor(() => expect(ready()).toBe('1'));
      expect(document.documentElement.dataset.slideCount).toBe('3');
    });

    it('reports the new slide after navigating, and not before it has rendered', async () => {
      render(Presentomatic);
      await waitFor(() => expect(ready()).toBe('1'));

      window.location.hash = '#2';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      expect(ready()).not.toBe('1');
      await waitFor(() => expect(ready()).toBe('2'));
      expect(screen.getByText('Second slide content')).toBeInTheDocument();
    });

    it('reports an error for invalid front matter', async () => {
      markdownToServe = `---\nanimations: "maybe"\n---\n${mockMarkdown}`;
      render(Presentomatic);
      await waitFor(() => expect(ready()).toBe('error'));
    });
  });

  describe('loading failures', () => {
    it('shows an error instead of a blank deck when the theme fails to load', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      themeGate.fail = new Error('Failed to fetch dynamically imported module: nord.css');
      render(Presentomatic);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Could not show test.md');
      expect(alert).toHaveTextContent('Failed to fetch dynamically imported module: nord.css');
      expect(ready()).toBe('error');
    });

    it('shows an error when the markdown cannot be fetched', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))
      );
      render(Presentomatic);

      expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch');
    });

    it('shows no slide until the presentation CSS has loaded', async () => {
      let release!: () => void;
      stylesheetGate.wait = new Promise((resolve) => (release = resolve));
      render(Presentomatic);

      await waitFor(() => expect(stylesheetHrefs()).toEqual(['a.css', 'b.css', 'c.css']));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.queryByText('First slide content')).not.toBeInTheDocument();

      release();
      await screen.findByText('First slide content');
    });
  });
});
