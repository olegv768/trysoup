import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Company } from '../data/types';
import { homeHref, useRoute } from '../router';
import { useMode } from '../mode';
import { jumpAfterNavigation, jumpTo } from './scroll';
import { PixelSoup } from './PixelSoup';
import { SiteMark } from './SiteMark';

export function Layout({ company, children }: { company: Company; children: ComponentChildren }) {
  return (
    <>
      <a class="skip" href="#main" onClick={(event) => (event.preventDefault(), jumpTo('main'))}>
        Skip to content
      </a>
      <Header company={company} />
      <main id="main" class="page-enter">
        {children}
      </main>
      <Footer company={company} />
    </>
  );
}

function Header({ company }: { company: Company }) {
  const route = useRoute();
  const onHome = route.name === 'home';

  // On the home page the links scroll; elsewhere they go home and then scroll there.
  const jump = (id: string) => (event: Event) => {
    if (!onHome) return jumpAfterNavigation(id);
    event.preventDefault();
    jumpTo(id);
  };
  const hasAbout = company.about.length > 0 || company.links.length > 0;

  return (
    <header class="site-header">
      <div class="container site-header__bar">
        <a href={homeHref} class="wordmark">
          <SiteMark class="wordmark__mark" />
          <span dir="auto" class="wordmark__name">
            {company.name}
          </span>
        </a>
        <nav class="site-nav" aria-label="Main">
          {hasAbout && (
            <a href={homeHref} class="site-nav__link site-nav__link--wide" onClick={jump('about')}>
              About
            </a>
          )}
          <ModeSwitch />
          <a href={homeHref} class="btn btn--ink btn--small site-nav__cta" onClick={jump('projects')}>
            Projects
          </a>
        </nav>
      </div>
    </header>
  );
}

function ModeSwitch() {
  const [mode, toggle] = useMode();
  return (
    <button type="button" class="mode-switch" aria-pressed={mode === 'dark'} aria-label="Dark theme" onClick={toggle}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        aria-hidden="true"
      >
        {mode === 'dark' ? (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" stroke-linejoin="round" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"
              stroke-linecap="round"
            />
          </>
        )}
      </svg>
    </button>
  );
}

/** A mast: the company name set large, and the way to reach it. Its links live in the About band. */
function Footer({ company }: { company: Company }) {
  // The name drops in and the sticker slaps on the first time the footer comes into view.
  // Without script or observer the footer simply shows (data-drop stays unset).
  const footer = useRef<HTMLElement>(null);
  const [drop, setDrop] = useState<'waiting' | 'in' | undefined>(undefined);
  useEffect(() => {
    const element = footer.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setDrop('waiting');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setDrop('in');
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <footer ref={footer} class="site-footer" data-drop={drop}>
      <div class="container site-footer__grid">
        <div class="site-footer__brand">
          <p class="site-footer__mast" dir="auto">
            {company.name}
          </p>
          <PixelSoup />
        </div>
        {company.email && (
          <div class="site-footer__contact">
            <p class="field__label">Email</p>
            {company.email.href ? (
              <a href={company.email.href} dir="auto">
                {company.email.address}
              </a>
            ) : (
              <p dir="auto">{company.email.address}</p>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
