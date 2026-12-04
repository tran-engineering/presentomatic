import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/svelte';
import Presentomatic from './Presentomatic.svelte';

// Lets a test hold applyTheme() open to check that slides wait for the theme.
const themeGate = vi.hoisted(() => ({ wait: null as Promise<void> | null }));
vi.mock('./themes/applyTheme', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./themes/applyTheme')>();
  return {
    applyTheme: vi.fn(async (name: string) => {
      if (themeGate.wait) await themeGate.wait;
      return actual.applyTheme(name);
    })
  };
});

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
  });
});
