import { inject } from '@vercel/analytics';
import type { ComponentType } from 'react';
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import './styles.css';

const TOOL_LOADERS: Record<string, () => Promise<{ default: ComponentType }>> = {
  '/json-formatter': () => import('./tools/JsonFormatter'),
  '/base64': () => import('./tools/Base64Tool'),
  '/hash': () => import('./tools/HashGenerator'),
  '/uuid': () => import('./tools/UuidGenerator'),
  '/regex': () => import('./tools/RegexTester'),
  '/timestamp': () => import('./tools/TimestampConverter'),
};

async function startTool() {
  const root = document.getElementById('tool');
  const load = root && TOOL_LOADERS[root.dataset.tool ?? ''];
  if (!root || !load) return;
  const [{ hydrateRoot }, { default: Tool }] = await Promise.all([import('react-dom/client'), load()]);
  hydrateRoot(root, <Tool />);
}

function startThemeToggle() {
  document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
    const dark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('bytetoolbox-ui-theme', dark ? 'dark' : 'light');
    } catch {
      // Private windows can refuse storage. The switch still works for this page.
    }
  });
}

function addCopyButtons() {
  document.querySelectorAll<HTMLElement>('.snippet-box').forEach((box) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn snippet-copy';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', 'Copy code');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(box.querySelector('code')?.textContent ?? '');
        button.textContent = 'Copied';
      } catch {
        button.textContent = 'Copy blocked';
      }
      setTimeout(() => (button.textContent = 'Copy'), 1600);
    });
    box.append(button);
  });
}

/** The old site saved itself with a service worker and kept serving stale pages. Clear what is left of it. */
async function removeOldServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));
  if ('caches' in window) {
    const names = (await caches.keys()).filter((name) => name.startsWith('bytetoolbox-'));
    await Promise.all(names.map((name) => caches.delete(name)));
  }
}

/** On a phone the row of tools scrolls, so bring the current one into view. */
function showCurrentTool() {
  const strip = document.querySelector<HTMLElement>('.strip ul');
  const current = strip?.querySelector<HTMLElement>('[aria-current]');
  if (strip && current) strip.scrollLeft = current.offsetLeft + current.offsetWidth - strip.clientWidth + 16;
}

startThemeToggle();
showCurrentTool();
addCopyButtons();
void startTool();
removeOldServiceWorker().catch(() => {});
if (import.meta.env.PROD) inject({ mode: 'production' });
