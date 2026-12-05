<script lang="ts">
  import './themes/_default-colors.scss';
  import './themes/_layout.scss';
  import { onDestroy, onMount } from 'svelte';

  import { MarkdownParser } from './util/MarkdownParser';
  import { parseFrontMatter, resolveCssFiles } from './util/frontMatter.js';
  import { applyTheme } from './themes/applyTheme';
  import { THEME_NAMES } from './themes/index';
  import {
    computedThemeVariables,
    mermaidThemeConfig,
    type MermaidThemeConfig
  } from './themes/variables';
  import { addStylesheets } from './util/stylesheets';
  import Slide from './presentomatic/Slide.svelte';
  import { type Slide as SlideType } from './util/MarkdownParser';
  import Navigation from './presentomatic/Navigation.svelte';
  import Laserpointer from './presentomatic/Laserpointer.svelte';
  import ConfigNotice from './presentomatic/ConfigNotice.svelte';
  import ProgressBar from './presentomatic/ProgressBar.svelte';
  import favicon from './assets/favicon.ico';

  const searchParams = new URLSearchParams(window.location.search);
  const file = searchParams.get('f') || MARKDOWN_FILES[0];
  // `?no-animations` always wins over the deck's front matter (the pdf command relies on it).
  const urlDisablesAnimations = searchParams.get('no-animations') !== null;
  let disableAnimations = urlDisablesAnimations;

  let currentSlide: SlideType | undefined;

  let slides: SlideType[] = [];

  // Presentation-directory stylesheets for this deck; added once the front matter is read.
  let cssLinks: HTMLLinkElement[] = [];
  let errorTitle = '';
  let errorMessages: string[] = [];
  // Front-matter problems the deck recovers from, shown over the slides. Not shown with
  // `?no-animations`, which the pdf command uses, so they never end up in an export.
  let configNotices: string[] = [];
  let mermaidTheme: MermaidThemeConfig | null = null;

  // Signals to `presentomatic pdf` (and other automation) when the current slide is fully
  // rendered: `data-presentomatic-ready` is the slide number, or `error`. `data-slide-count`
  // is the number of slides in the deck.
  const root = document.documentElement;

  function showError(title: string, messages: string[]) {
    errorTitle = title;
    errorMessages = messages;
    root.dataset.presentomaticReady = 'error';
  }

  onMount(async () => {
    try {
      const md = await (await fetch(file)).text();
      const { config, body, errors, warnings, notices } = parseFrontMatter(md, THEME_NAMES);
      const css = resolveCssFiles(config.include_css_files, CSS_FILES);
      for (const warning of [...warnings, ...notices, ...css.warnings]) {
        console.warn(`${file}: ${warning}`);
      }
      if (errors.length > 0) {
        showError(`Invalid front matter in ${file}`, errors);
        return;
      }
      configNotices = [...notices, ...css.warnings];

      disableAnimations = urlDisablesAnimations || !config.animations;
      const stylesheets = addStylesheets(css.files);
      cssLinks = stylesheets.links;

      // Wait for the theme's and the deck's styles so no slide is ever shown (or exported
      // to PDF) unstyled.
      const [, parsedSlides] = await Promise.all([
        applyTheme(config.theme),
        MarkdownParser.mdToSlides(body),
        stylesheets.loaded
      ]);
      // After the theme and the deck's CSS are applied, so user overrides reach diagrams.
      mermaidTheme = mermaidThemeConfig(computedThemeVariables());
      slides = parsedSlides;
      root.dataset.slideCount = String(slides.length);
      currentSlide = slides[0];
      const requestedPage = parseInt(window.location.hash.replace('#', ''));
      navigate(requestedPage);
    } catch (error) {
      console.error(error);
      showError(`Could not show ${file}`, [error instanceof Error ? error.message : String(error)]);
    }
  });

  onDestroy(() => {
    cssLinks.forEach((link) => link.remove());
    delete root.dataset.presentomaticReady;
    delete root.dataset.slideCount;
  });

  function handleSlideRendered(slide: SlideType) {
    if (slide === currentSlide) {
      root.dataset.presentomaticReady = String(getSlideNum(slide));
    }
  }

  function navigate(to: number) {
    if (isNaN(to) || to < 1 || to > slides.length) {
      return;
    } else {
      window.location.hash = `#${to}`;
      if (slides[to - 1] !== currentSlide) {
        // Not ready again until the new slide reports that it has rendered.
        delete root.dataset.presentomaticReady;
        currentSlide = slides[to - 1];
      }
    }
  }

  function nextSlide() {
    navigate(getSlideNum(currentSlide) + 1);
  }

  function previousSlide() {
    navigate(getSlideNum(currentSlide) - 1);
  }

  function getSlideNum(slide: SlideType | undefined) {
    if (!slide) return 0;
    return slides.indexOf(slide) + 1;
  }

  function handleHashChange() {
    const requestedPage = parseInt(window.location.hash.replace('#', ''));
    navigate(requestedPage);
  }
</script>

<svelte:window on:hashchange={handleHashChange} />

<svelte:head>
  <title>🖵 {currentSlide?.title}</title>
  <link rel="icon" href={favicon} />
</svelte:head>

<main>
  {#if errorMessages.length > 0}
    <div class="config-error" role="alert">
      <h2>{errorTitle}</h2>
      <ul>
        {#each errorMessages as error, index (index)}
          <li>{error}</li>
        {/each}
      </ul>
    </div>
  {:else if currentSlide}
    {#if !urlDisablesAnimations}
      <ConfigNotice title={`Front matter in ${file}`} messages={configNotices} />
      <ProgressBar current={getSlideNum(currentSlide)} total={slides.length} {disableAnimations} />
    {/if}
    <Slide
      slide={currentSlide}
      {disableAnimations}
      {mermaidTheme}
      nextSlide={() => nextSlide()}
      previousSlide={() => previousSlide()}
      onrendered={handleSlideRendered}
    />
  {/if}
</main>
<Laserpointer />
<Navigation
  {slides}
  {currentSlide}
  {disableAnimations}
  hideControls={urlDisablesAnimations}
  currentFile={file}
  files={MARKDOWN_FILES}
/>
