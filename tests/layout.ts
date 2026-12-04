import type { Page } from '@playwright/test';

// Measures a rendered page for the gate: links, injected HTML, empty boxes,
// broken images, and text as drawn (cut off by an overflow box or the screen
// edge, or drawn over other text). Shared by gate.spec.ts and layout.spec.ts.

/** Waits for fonts and finite animations, then measures the page from the top. */
export async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const finite = document
      .getAnimations()
      .filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)));
    await Promise.race([
      Promise.all(finite.map((animation) => animation.finished.catch(() => undefined))),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    // Let images on screen finish loading, then give the error handler of a missing one time to hide it.
    const pause = () => new Promise((resolve) => setTimeout(resolve, 50));
    const onScreen = (img: HTMLImageElement) => img.loading !== 'lazy' || img.getBoundingClientRect().top < innerHeight;
    const loading = () => [...document.images].some((img) => !img.complete && onScreen(img));
    const broken = () =>
      [...document.images].some(
        (img) => img.complete && img.naturalWidth === 0 && img.getBoundingClientRect().width > 0,
      );
    for (let waited = 0; loading() && waited < 3000; waited += 50) await pause();
    await pause();
    for (let waited = 0; broken() && waited < 1000; waited += 50) await pause();
    window.scrollTo(0, 0);
  });
}

export interface Layout {
  /** Address of the measured page, for failure messages. */
  at: string;
  overflow: string;
  text: string;
  unsafeLinks: string[];
  emptyBoxes: string[];
  brokenImages: string[];
  injected: string[];
  cut: { text: string; by: string; readable: boolean }[];
  overlaps: string[];
}

/**
 * Everything one rendered page is checked for. Layout is judged on the
 * rectangles of text as drawn: a line hidden by an overflow box is cut off,
 * two lines drawn over each other overlap.
 */
export async function measure(page: Page, builtTags: Record<string, number>): Promise<Layout> {
  await settle(page);
  return page.evaluate((builtTags) => {
    const root = document.documentElement;
    const viewWidth = root.clientWidth;
    const snippet = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 70);
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).slice(0, 3).join('.')}` : ''}`;

    // ---- page-level checks ----------------------------------------------------
    window.scrollTo({ left: 10000, top: 0, behavior: 'instant' });
    const scrolledX = window.scrollX;
    window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    let overflow = '';
    if (scrolledX > 0 || root.scrollWidth > viewWidth) {
      // Name the innermost element that sticks out, so the failure points at the cause.
      const wide = [...document.querySelectorAll('body *')].filter(
        (el) => el.getBoundingClientRect().right > viewWidth + 1,
      );
      const culprit = wide.find((el) => !wide.some((other) => other !== el && el.contains(other)));
      overflow = `page scrolls sideways: scrollWidth ${root.scrollWidth}, width ${viewWidth}, scrollX ${scrolledX}; ${culprit ? `${describe(culprit)} "${snippet(culprit.textContent ?? '')}" ends at ${Math.round(culprit.getBoundingClientRect().right)}px` : ''}`;
    }

    const unsafeLinks = [...document.querySelectorAll('a[href], area[href]')]
      .map((a) => a.getAttribute('href') ?? '')
      .filter((href) => !/^(https?:|mailto:|#)/i.test(href.trim()));
    for (const el of document.querySelectorAll('[src], [action], [formaction], [data]')) {
      for (const name of ['src', 'action', 'formaction', 'data']) {
        const value = el.getAttribute(name);
        if (value && /^\s*(javascript|vbscript|data:text\/html)/i.test(value))
          unsafeLinks.push(`${describe(el)} ${name}=${value}`);
      }
    }

    const injected: string[] = [];
    for (const [tag, count] of Object.entries(builtTags)) {
      const found = document.getElementsByTagName(tag).length;
      if (found > count) injected.push(`${found} <${tag}> (index.html has ${count})`);
    }
    for (const el of document.querySelectorAll('body *')) {
      const handler = [...el.attributes].find((attribute) => attribute.name.startsWith('on'));
      if (handler) injected.push(`${describe(el)} ${handler.name}=${handler.value.slice(0, 40)}`);
    }
    if ((window as unknown as { __xss?: unknown }).__xss !== undefined) injected.push('window.__xss was set');
    if (document.title === 'XSS') injected.push('document.title was changed by data');

    const visible = (el: Element) =>
      el.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
        checkOpacity: true,
        checkVisibilityCSS: true,
      } as CheckVisibilityOptions);
    const emptyBoxes = [
      ...document.querySelectorAll(
        'article, section, aside, nav, li, ul, ol, dl, dd, dt, p, h1, h2, h3, h4, h5, h6, figure, figcaption, blockquote, pre, code, td, th, a, button',
      ),
    ]
      .filter(
        (el) =>
          visible(el) &&
          !el.textContent?.trim() &&
          !el.querySelector('img, svg, picture, video, canvas, input, select, textarea') &&
          !el.getAttribute('aria-label') &&
          !el.getAttribute('title'),
      )
      .map((el) => el.outerHTML.slice(0, 120));

    const brokenImages = [...document.images]
      .filter((img) => img.complete && img.naturalWidth === 0 && visible(img) && img.getBoundingClientRect().width > 0)
      .map((img) => img.currentSrc || img.src);

    // ---- text as drawn ----------------------------------------------------------
    interface Clip {
      el: Element;
      left: number;
      top: number;
      right: number;
      bottom: number;
      hiddenX: boolean;
      hiddenY: boolean;
    }
    const clipCache = new Map<Element, Clip[]>();
    const clips = (el: Element | null): Clip[] => {
      if (!el) return [];
      const cached = clipCache.get(el);
      if (cached) return cached;
      const style = getComputedStyle(el);
      let parent = el.parentElement;
      if (style.position === 'fixed') parent = null;
      else if (style.position === 'absolute') {
        // Overflow boxes between an absolute element and its containing block do not clip it.
        while (parent && parent !== root && getComputedStyle(parent).position === 'static')
          parent = parent.parentElement;
      }
      const result = [...clips(parent)];
      const clipX = style.overflowX !== 'visible';
      const clipY = style.overflowY !== 'visible';
      if ((clipX || clipY) && el !== root) {
        const box = el.getBoundingClientRect();
        result.push({
          el,
          left: clipX ? box.left : -Infinity,
          right: clipX ? box.right : Infinity,
          top: clipY ? box.top : -Infinity,
          bottom: clipY ? box.bottom : Infinity,
          hiddenX: clipX && /hidden|clip/.test(style.overflowX),
          hiddenY: clipY && /hidden|clip/.test(style.overflowY),
        });
      }
      clipCache.set(el, result);
      return result;
    };

    const skip = 'script, style, noscript, template, select, option, textarea, [aria-hidden="true"]';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const drawn: {
      node: number;
      left: number;
      top: number;
      right: number;
      bottom: number;
      text: string;
      el: Element;
    }[] = [];
    const cut: Layout['cut'] = [];
    const range = document.createRange();
    let index = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode(), index++) {
      const el = node.parentElement;
      if (!el || !node.textContent?.trim() || el.closest(skip) || !visible(el)) continue;
      range.selectNodeContents(node);
      const boxes = clips(el);
      // Visually hidden text for screen readers sits in a 1px box on purpose.
      if (boxes.some((box) => box.right - box.left <= 2 || box.bottom - box.top <= 2)) continue;
      let wasCut = '';
      for (const rect of range.getClientRects()) {
        if (rect.width < 1 || rect.height < 1) continue;
        let { left, top, right, bottom } = rect;
        for (const box of boxes) {
          const lostX = Math.max(0, box.left - left) + Math.max(0, right - box.right);
          const lostY = Math.max(0, box.top - top) + Math.max(0, bottom - box.bottom);
          if ((box.hiddenX && lostX > 2) || (box.hiddenY && lostY > rect.height * 0.4)) wasCut ||= describe(box.el);
          left = Math.max(left, box.left);
          right = Math.min(right, box.right);
          top = Math.max(top, box.top);
          bottom = Math.min(bottom, box.bottom);
        }
        const offScreen = left < -1 || right > viewWidth + 1;
        const focusable = el.closest('a, button');
        if (offScreen && !(focusable && (right <= 0 || left >= viewWidth))) wasCut ||= 'the edge of the screen';
        if (right - left > 2 && bottom - top > 2)
          drawn.push({ node: index, left, top, right, bottom, text: node.textContent, el });
      }
      if (wasCut) {
        // A way to read it: a tooltip with the text, a control that expands it, or a card linking to the full page.
        const card = el.closest('article, li');
        const readable = Boolean(
          el.closest('[title]') ||
          el.closest('a[href^="#/projects/"]') ||
          card?.querySelector('a[href^="#/projects/"], button[aria-expanded="false"], summary'),
        );
        cut.push({ text: snippet(node.textContent), by: wasCut, readable });
      }
    }

    const overlaps: string[] = [];
    drawn.sort((a, b) => a.top - b.top);
    for (let i = 0; i < drawn.length && overlaps.length < 5; i++) {
      const a = drawn[i]!;
      for (let j = i + 1; j < drawn.length && drawn[j]!.top < a.bottom; j++) {
        const b = drawn[j]!;
        if (a.node === b.node) continue;
        const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (width > 2 && height > Math.max(2, 0.3 * Math.min(a.bottom - a.top, b.bottom - b.top))) {
          overlaps.push(`"${snippet(a.text)}" (${describe(a.el)}) over "${snippet(b.text)}" (${describe(b.el)})`);
          break;
        }
      }
    }

    return {
      at: location.hash || '#/',
      overflow,
      text: document.body.innerText,
      unsafeLinks,
      emptyBoxes,
      brokenImages,
      injected,
      cut,
      overlaps,
    };
  }, builtTags);
}
