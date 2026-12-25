import type { ReactNode } from 'react';
import { SISTER_SITES } from '@/lib/site';
import { TOOLS } from '@/lib/tools';

export function Logo() {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
      <path className="logo-case" d="M11 9V6.5A2.5 2.5 0 0 1 13.5 4h5A2.5 2.5 0 0 1 21 6.5V9h5.5A2.5 2.5 0 0 1 29 11.5v14a2.5 2.5 0 0 1-2.5 2.5h-21A2.5 2.5 0 0 1 3 25.5v-14A2.5 2.5 0 0 1 5.5 9H11Zm2.6 0h4.8V6.6h-4.8V9Z" />
      <path className="logo-code" d="m11 14.5-4 4 4 4M21 14.5l4 4-4 4" />
      <path className="logo-gem" d="m16 14.6 3.9 3.9-3.9 3.9-3.9-3.9z" />
    </svg>
  );
}

export function Layout({ path, children }: { path: string; children: ReactNode }) {
  const inGuides = path.startsWith('/blog');
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="top">
        <div className="wrap top-row">
          <a className="logo" href="/" aria-label="ByteToolBox home" aria-current={path === '/' ? 'page' : undefined}>
            <Logo />
            <span>
              Byte<b>ToolBox</b>
            </span>
          </a>
          <nav className="top-nav" aria-label="Main">
            <a href="/blog" aria-current={inGuides ? 'page' : undefined}>
              Guides
            </a>
            <button type="button" className="theme" data-theme-toggle aria-label="Switch between light and dark">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.25" />
                <path d="M12 3.75a8.25 8.25 0 0 1 0 16.5z" />
              </svg>
            </button>
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="foot">
        <div className="wrap foot-row">
          <div>
            <h2>More tools</h2>
            <ul className="sisters">
              {SISTER_SITES.map((site) => (
                <li key={site.url}>
                  <a href={site.url}>{site.name}</a>
                  <span>{site.blurb}</span>
                </li>
              ))}
            </ul>
          </div>
          <p>
            Your input stays in your browser. Visits are counted without cookies. <a href="https://github.com/KrishnaSathvik/byte-toolbox">Source on GitHub</a>
          </p>
        </div>
      </footer>
    </>
  );
}

export function ToolStrip({ current }: { current: string }) {
  return (
    <nav className="strip" aria-label="Tools">
      <ul className="wrap">
        {TOOLS.map((tool) => (
          <li key={tool.path}>
            <a href={tool.path} aria-current={tool.path === current ? 'page' : undefined}>
              {tool.short}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
