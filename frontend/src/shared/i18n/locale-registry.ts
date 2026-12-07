import english from './locales/en/translation.json';

export const DEFAULT_LOCALE = 'en' as const;

/**
 * Register future locales here. Each entry owns its translation resource and
 * layout direction, so feature components do not need locale-specific changes.
 */
export const localeRegistry = {
  en: {
    displayName: 'English',
    direction: 'ltr',
    translation: english,
  },
} as const;

export type SupportedLocale = keyof typeof localeRegistry;

export function getLocaleDirection(locale: string): 'ltr' | 'rtl' {
  const baseLocale = locale.toLowerCase().split(/[-_]/, 1)[0] as SupportedLocale;
  return localeRegistry[baseLocale]?.direction ?? localeRegistry[DEFAULT_LOCALE].direction;
}
