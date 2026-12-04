import { afterEach, describe, expect, it, vi } from 'vitest';
import { addStylesheets } from './stylesheets';

describe('addStylesheets', () => {
  afterEach(() => {
    document.head.querySelectorAll('link[data-presentation-css]').forEach((l) => l.remove());
    vi.useRealTimers();
  });

  it('adds the stylesheets to <head> in order', () => {
    const { links } = addStylesheets(['b.css', 'a.css']);
    const added = [...document.head.querySelectorAll('link[data-presentation-css]')];
    expect(added).toEqual(links);
    expect(added.map((l) => l.getAttribute('href'))).toEqual(['b.css', 'a.css']);
    expect(links.every((l) => l.rel === 'stylesheet')).toBe(true);
  });

  it('resolves once every stylesheet has loaded or failed', async () => {
    const { links, loaded } = addStylesheets(['a.css', 'missing.css']);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let settled = false;
    loaded.then(() => (settled = true));

    links[0].dispatchEvent(new Event('load'));
    await Promise.resolve();
    expect(settled).toBe(false);

    links[1].dispatchEvent(new Event('error'));
    await loaded;
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('missing.css'));
  });

  it('resolves after the timeout if a stylesheet never finishes', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { loaded } = addStylesheets(['slow.css'], 1000);
    vi.advanceTimersByTime(1000);
    await loaded;
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('slow.css'));
  });

  it('resolves immediately when there are no stylesheets', async () => {
    await expect(addStylesheets([]).loaded).resolves.toBeUndefined();
  });
});
