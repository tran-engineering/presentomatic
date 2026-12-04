#!/usr/bin/env node

import { fileURLToPath } from 'node:url';
import { createServer, build, defineConfig } from 'vite';
import { program } from 'commander';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'path';
import pdflib from 'pdf-lib';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const reloader = (watchDir) => ({
  name: 'custom-hmr',
  enforce: 'post',
  configureServer(server) {
    const chokidar = server.watcher;
    chokidar.add(watchDir);
    chokidar.on('change', (file) => {
      if (file.endsWith('.md') || file.endsWith('.css')) {
        console.log(`Hot reload: ${path.basename(file)} changed!`);
        server.ws.send({
          type: 'full-reload',
          path: '*'
        });
      }
    });
  }
});

async function viteConfig(arg, options) {
  const dir = resolve(arg);
  const markdownFiles = (await fs.readdir(dir))
    .filter((file) => file.endsWith('.md'))
    .filter((file) => file != 'README.md')
    .sort();
  const cssFiles = (await fs.readdir(dir)).filter((file) => file.endsWith('.css')).sort();
  if (markdownFiles.length === 0) {
    throw new Error('No markdown files found');
  }
  return defineConfig({
    configFile: false,
    root: __dirname,
    server: {
      port: options.port,
      host: true
    },
    publicDir: resolve(arg),
    build: {
      outDir: options.output ? resolve(options.output) : undefined,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('highlight.js/lib/core')) return 'vendor-highlight-core';
            if (id.includes('d3-selection') || id.includes('d3-transition')) return 'vendor-d3';
            if (id.includes('marked')) return 'vendor-marked';
          }
        }
      }
    },
    plugins: [svelte(), reloader(dir)],
    base: '',
    optimizeDeps: {
      include: ['highlight.js/lib/core', 'd3-selection', 'd3-transition', 'marked']
    },
    define: {
      MARKDOWN_FILES: JSON.stringify(markdownFiles),
      CSS_FILES: JSON.stringify(cssFiles)
    }
  });
}

program
  .command('serve', { isDefault: true })
  .description('Serve the presentation')
  .option('-p, --port <port>', 'Port to run the server on', '1337')
  .argument(
    '[string]',
    'Path to the public directory defaults to current directory. Must contain PRESENTATION.md',
    '.'
  )
  .action(async (arg, options) => {
    const server = await createServer(await viteConfig(arg, options));
    await server.listen();

    server.printUrls();
  });

program
  .command('build')
  .description('Build static html for the presentation')
  .option('-o, --output <dir>', 'Output directory for the built files', 'dist')
  .argument(
    '[string]',
    'Path to the public directory defaults to current directory. Must contain PRESENTATION.md',
    '.'
  )
  .action(async (args, options) => {
    console.log(await viteConfig(args, options));
    await build(await viteConfig(args, options));
  });

program
  .command('pdf')
  .description('Save presentation to a PDF')
  .option('-p, --port <port>', 'Port to run the server on', '1337')
  .option('-o, --output <dir>', 'Output directory for the built files', '.')
  .argument(
    '[string]',
    'Path to the public directory defaults to current directory. Must contain PRESENTATION.md',
    '.'
  )
  .action(async (arg, options) => {
    const c = await viteConfig(arg, options);
    const server = await createServer(c);
    await server.listen();

    console.log(`Server is running on port: ${server.resolvedUrls.local[0]}`);
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    for (const file of JSON.parse(c.define.MARKDOWN_FILES)) {
      const baseUrl = `${server.resolvedUrls.local[0]}?f=${encodeURIComponent(file)}&no-animations`;
      const page = await browser.newPage();
      try {
        const pdfDoc = await pdflib.PDFDocument.create();
        // The app reports the slide count itself, so separators inside code blocks and
        // front matter can't be miscounted.
        let slideCount = 1;
        for (let slide = 1; slide <= slideCount; slide++) {
          const url = `${baseUrl}#${slide}`;
          console.log(`Goto ${url}`);
          await page.goto(url);
          await waitForRenderedSlide(page, slide);
          if (slide === 1) {
            slideCount = Number(
              await page.evaluate(() => document.documentElement.dataset.slideCount)
            );
            console.log(`Total pages: ${slideCount}`);
          }
          const pdfBytes = await page.pdf({ format: 'A4', landscape: true, printBackground: true });
          const pdfPage = await pdflib.PDFDocument.load(pdfBytes);
          const [p] = await pdfDoc.copyPages(pdfPage, [0]);
          pdfDoc.addPage(p);
        }

        const outFile = file.replace('.md', '.pdf');
        const pdfBytes = await pdfDoc.save();
        const realPath = resolve(options.output, outFile);
        await fs.writeFile(realPath, pdfBytes);
        console.log(`PDF saved to ${realPath}`);
      } catch (error) {
        console.error(`Could not export ${file}: ${error.message}`);
        process.exitCode = 1;
      } finally {
        await page.close();
      }
    }
    await browser.close();
    await server.close();
  });

program
  .command('setup-github-workflow')
  .description('Create a GitHub Actions workflow to deploy the presentation to GitHub Pages')
  .option('-b, --branch <branch>', 'Branch to deploy from', 'main')
  .argument('[string]', 'Path to the presentation directory, relative to the repo root', '.')
  .action(async (arg, options) => {
    const workflowDir = resolve('.github', 'workflows');
    await fs.mkdir(workflowDir, { recursive: true });

    const workflowPath = path.join(workflowDir, 'static.yml');
    const buildStep = arg === '.' ? `npx presentomatic build` : `npx presentomatic build ${arg}`;

    const workflow = `# Simple workflow for deploying static content to GitHub Pages
name: Deploy a Presentomatic slide show to GitHub Pages

on:
  push:
    branches: ['${options.branch}']
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: 'pages'
  cancel-in-progress: false

jobs:
  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v6
      - name: Setup Node
        uses: actions/setup-node@v6.4.0
      - name: Install Presentomatic
        run: npm i presentomatic
      - name: Build static HTML
        run: ${buildStep}
      - name: Setup Pages
        uses: actions/configure-pages@v6
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v5
        with:
          path: 'dist'
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5
`;

    await fs.writeFile(workflowPath, workflow);
    console.log(`Workflow written to ${workflowPath}`);

    let pagesUrl = 'https://github.com/<owner>/<repo>/settings/pages';
    try {
      const { execSync } = await import('node:child_process');
      const remote = execSync('git remote get-url origin', { encoding: 'utf-8' }).trim();
      const match = remote.match(/github\.com[:/](.+?)(?:\.git)?$/);
      if (match) pagesUrl = `https://github.com/${match[1]}/settings/pages`;
    } catch {
      // No git remote: keep the generic settings URL.
    }

    console.log(`\nNext step: enable GitHub Pages for this repository.`);
    console.log(`  ${pagesUrl}`);
    console.log(`  Set the source to "GitHub Actions".`);
  });

program.parse();

const SLIDE_RENDER_TIMEOUT_MS = 30_000;

// Waits until the app reports that slide `slide` is fully rendered (theme, presentation CSS,
// code highlighting and Mermaid diagrams), then for web fonts. Throws if the deck shows an
// error. If a slide never reports, it is captured anyway after a timeout, with a warning.
async function waitForRenderedSlide(page, slide) {
  let state;
  try {
    const handle = await page.waitForFunction(
      (expected) => {
        const ready = document.documentElement.dataset.presentomaticReady;
        return ready === expected || ready === 'error' ? ready : false;
      },
      { timeout: SLIDE_RENDER_TIMEOUT_MS },
      String(slide)
    );
    state = await handle.jsonValue();
  } catch (error) {
    if (error.name !== 'TimeoutError') throw error;
    console.warn(
      `Slide ${slide} did not finish rendering within ${SLIDE_RENDER_TIMEOUT_MS / 1000} s; capturing it anyway.`
    );
  }
  if (state === 'error') {
    const message = await page.evaluate(
      () => document.querySelector('[role="alert"]')?.innerText ?? 'unknown error'
    );
    throw new Error(message.replace(/\n+/g, ' '));
  }
  await page.evaluate(() => document.fonts.ready);
}
