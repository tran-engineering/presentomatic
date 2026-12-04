<script lang="ts">
  import './styles/colors.scss';
  import './styles/presentomatic.scss';
  import { onMount } from 'svelte';

  import { MarkdownParser } from './util/MarkdownParser';
  import { parseFrontMatter, resolveCssFiles } from './util/frontMatter.js';
  import { applyTheme } from './themes/applyTheme';
  import { mermaidThemeConfig, type MermaidThemeConfig } from './themes/palettes';
  import Slide from './presentomatic/Slide.svelte';
  import { type Slide as SlideType } from './util/MarkdownParser';
  import Navigation from './presentomatic/Navigation.svelte';
  import Laserpointer from './presentomatic/Laserpointer.svelte';
  import favicon from './assets/favicon.ico';

  const searchParams = new URLSearchParams(window.location.search);
  const file = searchParams.get('f') || MARKDOWN_FILES[0];
  // `?no-animations` always wins over the deck's front matter (the pdf command relies on it).
  const urlDisablesAnimations = searchParams.get('no-animations') !== null;
  let disableAnimations = urlDisablesAnimations;

  let currentSlide: SlideType | undefined;

  let slides: SlideType[] = [];

  // Presentation-directory stylesheets for this deck; set once the front matter is read.
  let cssFiles: string[] = [];
  let configErrors: string[] = [];
  let mermaidTheme: MermaidThemeConfig | null = null;

  onMount(async () => {
    const md = await (await fetch(file)).text();
    const { config, body, errors, warnings } = parseFrontMatter(md);
    const css = resolveCssFiles(config.include_css_files, CSS_FILES);
    for (const warning of [...warnings, ...css.warnings]) {
      console.warn(`${file}: ${warning}`);
    }
    if (errors.length > 0) {
      configErrors = errors;
      return;
    }

    disableAnimations = urlDisablesAnimations || !config.animations;
    cssFiles = css.files;

    // Wait for the theme's styles so no slide is ever shown (or exported to PDF) unthemed.
    const [palette, parsedSlides] = await Promise.all([
      applyTheme(config.theme),
      MarkdownParser.mdToSlides(body)
    ]);
    mermaidTheme = mermaidThemeConfig(palette);
    slides = parsedSlides;
    currentSlide = slides[0];
    const requestedPage = parseInt(window.location.hash.replace('#', ''));
    navigate(requestedPage);
  });

  function navigate(to: number) {
    if (isNaN(to) || to < 1 || to > slides.length) {
      return;
    } else {
      window.location.hash = `#${to}`;
      currentSlide = slides[to - 1];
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
  {#each cssFiles as cssFile (cssFile)}
    <link rel="stylesheet" href={cssFile} />
  {/each}
</svelte:head>

<main>
  {#if configErrors.length > 0}
    <div class="config-error" role="alert">
      <h2>Invalid front matter in {file}</h2>
      <ul>
        {#each configErrors as error, index (index)}
          <li>{error}</li>
        {/each}
      </ul>
    </div>
  {:else if currentSlide}
    <Slide
      slide={currentSlide}
      {disableAnimations}
      {mermaidTheme}
      nextSlide={() => nextSlide()}
      previousSlide={() => previousSlide()}
    />
  {/if}
</main>
<Laserpointer />
<Navigation {slides} {currentSlide} {disableAnimations} currentFile={file} files={MARKDOWN_FILES} />
