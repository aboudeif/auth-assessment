import './styles/index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';
import { AppProviders } from './app/providers/AppProviders';
import { getLocaleDirection, i18n, i18nReady } from './shared/i18n';

async function bootstrap(): Promise<void> {
  await i18nReady;

  const language = i18n.resolvedLanguage ?? 'en';
  document.documentElement.lang = language;
  document.documentElement.dir = getLocaleDirection(language);
  document.title = i18n.t('app.documentTitle');

  const rootElement = document.getElementById('root');
  if (rootElement === null) throw new Error('The application root element is missing.');

  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}

void bootstrap();
