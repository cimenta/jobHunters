import { describe, expect, it } from 'vitest';
import { documentLanguage, isDocumentLanguage, languageName, parseDocumentLanguages } from './languages';

describe('document languages', () => {
  it('knows the names of the languages and returns an unknown code as it is', () => {
    expect(languageName('de')).toBe('German');
    expect(languageName('cs')).toBe('Czech');
    expect(languageName('xx')).toBe('xx');
    expect(isDocumentLanguage('toString')).toBe(false);
  });

  it('parses a comma-separated list, drops duplicates and refuses an empty list or an unknown language', () => {
    expect(parseDocumentLanguages(' en, cs ,en,de')).toEqual(['en', 'cs', 'de']);
    expect(parseDocumentLanguages('')).toBeUndefined();
    expect(parseDocumentLanguages('en,klingon')).toBeUndefined();
  });

  it('reads the language of a document made before documents had one from its application', () => {
    expect(documentLanguage({ language: '' }, { language: 'cs' })).toBe('cs');
    expect(documentLanguage({ language: 'de' }, { language: 'cs' })).toBe('de');
  });
});
