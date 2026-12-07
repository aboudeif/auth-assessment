import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LOCALE, localeRegistry } from './locale-registry';

const resources = Object.fromEntries(
  Object.entries(localeRegistry).map(([locale, configuration]) => [
    locale,
    { translation: configuration.translation },
  ]),
);

export const i18nReady = i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: Object.keys(localeRegistry),
  interpolation: { escapeValue: false },
  returnNull: false,
});

export { i18n };
export { DEFAULT_LOCALE, getLocaleDirection, localeRegistry } from './locale-registry';
