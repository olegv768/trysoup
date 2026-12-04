import { expect, test, type Page } from '@playwright/test';
import { measure } from './layout';

// Checks the gate's own detectors on small hand-made pages, so a detector that
// stops seeing problems fails here instead of letting a broken site pass.

const BASE = `<style>
  body { margin: 0; font: 16px/1.5 sans-serif; }
  .box { width: 300px; margin: 8px; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>`;
const LONG = 'Several words that need more than one line in a narrow box, and then some more words after that.';

async function render(page: Page, body: string) {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.setContent(`<!doctype html><html><head>${BASE}</head><body>${body}</body></html>`);
  return measure(page, { script: 0, style: 1, iframe: 0, object: 0, embed: 0, base: 0, form: 0 });
}

test('a clean page passes', async ({ page }) => {
  const result = await render(
    page,
    `<main class="box">
      <h1 style="line-height:1">A heading <span>with a span</span> that wraps onto a second line</h1>
      <p>${LONG}</p>
      <span class="sr-only">Only for screen readers, longer than one pixel</span>
      <pre style="overflow-x:auto">pip install ${'very-long-name-'.repeat(10)}</pre>
      <article style="position:relative;overflow:hidden;border-radius:8px"><b>Card</b><span style="position:absolute;top:0;right:0">Badge</span></article>
      <a href="#/" style="position:absolute;left:-9999px">Skip to content</a>
    </main>`,
  );
  expect(result.overflow).toBe('');
  expect(result.cut).toEqual([]);
  expect(result.overlaps).toEqual([]);
  expect(result.emptyBoxes).toEqual([]);
  expect(result.injected).toEqual([]);
});

test('clamped text with no way to read it is cut', async ({ page }) => {
  const result = await render(
    page,
    `<p class="box" style="display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden">${LONG}</p>`,
  );
  expect(result.cut.map((item) => item.readable)).toEqual([false]);
});

test('clamped text in a card that links to the project page is readable', async ({ page }) => {
  const result = await render(
    page,
    `<article class="box"><a href="#/projects/x">Name</a><p style="display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden">${LONG}</p></article>`,
  );
  expect(result.cut.map((item) => item.readable)).toEqual([true]);
});

test('an ellipsis cuts text', async ({ page }) => {
  const result = await render(
    page,
    `<p class="box" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${LONG}</p>`,
  );
  expect(result.cut).toHaveLength(1);
});

test('text drawn over text overlaps', async ({ page }) => {
  const result = await render(
    page,
    `<div class="box"><p>First paragraph of text</p><p style="margin-top:-30px">Second paragraph of text</p></div>`,
  );
  expect(result.overlaps).toHaveLength(1);
});

test('text pushed out under a hidden horizontal overflow is cut, not scrolled', async ({ page }) => {
  const result = await render(
    page,
    `<div style="overflow-x:hidden"><p style="width:600px">${'W'.repeat(60)}</p></div>`,
  );
  expect(result.overflow).toBe('');
  expect(result.cut).toHaveLength(1);
});

test('right-to-left text running off the left edge is cut', async ({ page }) => {
  const result = await render(page, `<p dir="rtl" style="width:340px">${'مرحبا'.repeat(30)}</p>`);
  expect(result.overflow).toBe('');
  expect(result.cut.map((item) => item.by)).toEqual(['the edge of the screen']);
});

test('content wider than the screen scrolls sideways', async ({ page }) => {
  const result = await render(page, `<p>${'W'.repeat(60)}</p>`);
  expect(result.overflow).not.toBe('');
});

test('HTML from data, unsafe links and empty boxes are found', async ({ page }) => {
  const result = await render(
    page,
    `<img src="x" onerror="window.__xss=1"><a href="javascript:alert(1)">js</a><ul><li></li></ul><iframe></iframe>`,
  );
  expect(result.injected.join('\n')).toMatch(/onerror/);
  expect(result.injected.join('\n')).toMatch(/iframe/);
  expect(result.unsafeLinks).toEqual(['javascript:alert(1)']);
  expect(result.emptyBoxes.length).toBeGreaterThan(0);
});
