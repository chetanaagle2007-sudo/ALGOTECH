import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from '@/App';
import { preloadedPublicPages, preloadPublicRoute } from '@/data/publicRoutes';
import '@/index.css';

function isDefaultDarkTheme(): boolean {
  try {
    return window.localStorage.getItem('algotech-theme') !== 'light';
  } catch {
    return true;
  }
}

const normalizedPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';

void preloadPublicRoute(window.location.pathname)
  .catch(() => undefined)
  .finally(() => {
    const rootEl = document.getElementById('root')!;
    const canHydrate =
      rootEl.hasAttribute('data-static-page') &&
      !window.location.search &&
      isDefaultDarkTheme() &&
      preloadedPublicPages.has(normalizedPath);

    if (canHydrate) {
      rootEl.querySelectorAll('form[inert]').forEach((form) => form.removeAttribute('inert'));
      hydrateRoot(
        rootEl,
        <StrictMode>
          <App />
        </StrictMode>,
      );
    } else {
      createRoot(rootEl).render(
        <StrictMode>
          <App />
        </StrictMode>,
      );
    }
  });
