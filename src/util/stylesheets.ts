/**
 * Adds `<link rel="stylesheet">` elements for the given hrefs to `<head>`, in order.
 * Returns the links plus a promise that settles once each has loaded or failed
 * (or after `timeoutMs`), so callers can wait before showing styled content.
 */
export function addStylesheets(
  hrefs: string[],
  timeoutMs = 10_000
): { links: HTMLLinkElement[]; loaded: Promise<void> } {
  const links: HTMLLinkElement[] = [];
  const waits: Promise<void>[] = [];
  for (const href of hrefs) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.presentationCss = '';
    // Listen before inserting, so a fast load is never missed.
    waits.push(waitForStylesheet(link, timeoutMs));
    document.head.appendChild(link);
    links.push(link);
  }
  return { links, loaded: Promise.all(waits).then(() => undefined) };
}

export function waitForStylesheet(link: HTMLLinkElement, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      console.warn(`Stylesheet ${link.getAttribute('href')} took longer than ${timeoutMs} ms`);
      resolve();
    }, timeoutMs);
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    link.addEventListener('load', done, { once: true });
    link.addEventListener(
      'error',
      () => {
        console.warn(`Could not load stylesheet ${link.getAttribute('href')}`);
        done();
      },
      { once: true }
    );
  });
}
