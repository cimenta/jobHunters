import type { Application, ApplicationDocument } from './types';

/** Languages a document may be written in: code -> English name (the name is used in the AI prompts). */
export const DOCUMENT_LANGUAGE_NAMES: Readonly<Record<string, string>> = {
  en: 'English', cs: 'Czech', sk: 'Slovak', de: 'German', pl: 'Polish', fr: 'French', es: 'Spanish', it: 'Italian',
  nl: 'Dutch', pt: 'Portuguese', hu: 'Hungarian', ro: 'Romanian', uk: 'Ukrainian', ru: 'Russian', sv: 'Swedish',
  da: 'Danish', fi: 'Finnish', no: 'Norwegian', hr: 'Croatian', sl: 'Slovenian', bg: 'Bulgarian', el: 'Greek',
  tr: 'Turkish', ja: 'Japanese', zh: 'Chinese',
};

export const DOCUMENT_LANGUAGE_CODES: readonly string[] = Object.keys(DOCUMENT_LANGUAGE_NAMES);

export const isDocumentLanguage = (code: string): boolean => Object.prototype.hasOwnProperty.call(DOCUMENT_LANGUAGE_NAMES, code);

/** English name of a language for an AI prompt; an unknown code is returned as it is. */
export const languageName = (code: string): string => (isDocumentLanguage(code) ? DOCUMENT_LANGUAGE_NAMES[code]! : code);

/** Comma-separated language codes; undefined when empty or when one code is not a known language. Duplicates are dropped. */
export function parseDocumentLanguages(raw: string): string[] | undefined {
  const codes = raw.split(',').map((part) => part.trim()).filter((part) => part !== '');
  if (codes.length === 0 || !codes.every(isDocumentLanguage)) return undefined;
  return [...new Set(codes)];
}

/** The language of a document; a document made before documents had a language takes the language of its application. */
export function documentLanguage(doc: Pick<ApplicationDocument, 'language'>, application: Pick<Application, 'language'>): string {
  return doc.language !== '' ? doc.language : application.language;
}

/** The distinct languages of the documents of one application, in the order of the documents. */
export function documentLanguageCodes(docs: readonly Pick<ApplicationDocument, 'language'>[], application: Pick<Application, 'language'>): string[] {
  return [...new Set(docs.map((doc) => documentLanguage(doc, application)))];
}
