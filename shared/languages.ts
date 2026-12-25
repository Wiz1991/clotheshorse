// The languages that names and colours of clothes can be written in.

export const LANGUAGES = [
  'bg',
  'cs',
  'da',
  'de',
  'el',
  'en',
  'es',
  'et',
  'fi',
  'fr',
  'hr',
  'hu',
  'it',
  'ja',
  'ko',
  'lt',
  'lv',
  'nb',
  'nl',
  'pl',
  'pt',
  'ro',
  'sk',
  'sl',
  'sr',
  'sv',
  'tr',
  'uk',
  'zh',
] as const;
export type Language = (typeof LANGUAGES)[number];

const NAMES = new Intl.DisplayNames('en-GB', { type: 'language' });
/** "Polish" */
export const languageName = (language: Language) => NAMES.of(language) ?? language;
