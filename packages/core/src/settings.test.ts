import { describe, expect, it } from 'vitest';
import { InMemoryKeyValueStore } from './key-value';
import type { Lock } from './lock';
import { errorOf } from './testing/errors';
import { parseSettings, PROMPT_MAX, SETTINGS_DEFAULTS, SettingsService } from './settings';

describe('parseSettings', () => {
  it('returns the defaults for an empty sheet', () => {
    const { settings, warnings } = parseSettings({});
    expect(settings).toMatchObject({
      ui_language: 'en',
      default_document_language: 'en',
      reminder_time: '08:00',
      reminder_email: '',
      availability_check_enabled: false,
      result_notices: true,
      availability_check_hours: [18],
      availability_immediate_rules: ['offline_text'],
      default_document_set: ['resume', 'cover_letter'],
    });
    expect(settings.offline_texts.length).toBeGreaterThan(0);
    expect(warnings).toEqual([]);
  });

  it('parses stored values', () => {
    const { settings } = parseSettings({
      ui_language: 'cs',
      availability_check_enabled: 'TRUE',
      result_notices: 'FALSE',
      availability_check_hours: '18, 8',
      availability_immediate_rules: 'offline_text,http_gone',
      offline_texts: 'gone\n\n  closed  \n',
      pdf_service_order: 'a, b ,',
      reminder_email: 'you@example.invalid',
    });
    expect(settings).toMatchObject({
      ui_language: 'cs',
      availability_check_enabled: true,
      result_notices: false,
      availability_check_hours: [8, 18],
      availability_immediate_rules: ['offline_text', 'http_gone'],
      offline_texts: ['gone', 'closed'],
      pdf_service_order: ['a', 'b'],
      reminder_email: 'you@example.invalid',
    });
  });

  it('has an empty status_styles setting by default and parses stored styles', () => {
    expect(parseSettings({}).settings.status_styles).toEqual({});
    const { settings, warnings } = parseSettings({ status_styles: '{"sent":{"color":"#2563eb"}}' });
    expect(settings.status_styles).toEqual({ sent: { color: '#2563eb' } });
    expect(warnings).toEqual([]);
  });

  it('falls back to the defaults and warns for invalid status_styles', () => {
    const { settings, warnings } = parseSettings({ status_styles: '{"sent":{"color":"blue"}}' });
    expect(settings.status_styles).toEqual({});
    expect(warnings).toEqual([{ code: 'setting_invalid', params: { key: 'status_styles', value: '{"sent":{"color":"blue"}}' } }]);
  });

  it('falls back to the default and warns on an invalid value', () => {
    const { settings, warnings } = parseSettings({ reminder_time: '25:00', ui_language: 'de', availability_check_hours: '24' });
    expect(settings.reminder_time).toBe('08:00');
    expect(settings.ui_language).toBe('en');
    expect(settings.availability_check_hours).toEqual([18]);
    expect(warnings).toEqual([
      { code: 'setting_invalid', params: { key: 'ui_language', value: 'de' } },
      { code: 'setting_invalid', params: { key: 'reminder_time', value: '25:00' } },
      { code: 'setting_invalid', params: { key: 'availability_check_hours', value: '24' } },
    ]);
  });
});

describe('SettingsService', () => {
  it('persists a valid update and returns the parsed settings', () => {
    const service = new SettingsService(new InMemoryKeyValueStore());
    expect(service.update({ ui_language: 'cs' }).ui_language).toBe('cs');
    expect(service.get().settings.ui_language).toBe('cs');
  });

  it('stores the colour mode and rejects an unknown one', () => {
    const service = new SettingsService(new InMemoryKeyValueStore());
    expect(service.get().settings.ui_theme).toBe('system');
    expect(service.update({ ui_theme: 'dark' }).ui_theme).toBe('dark');
    expect(() => service.update({ ui_theme: 'blue' })).toThrow();
  });

  it('validates everything before writing anything', () => {
    const store = new InMemoryKeyValueStore();
    const service = new SettingsService(store);
    const error = errorOf(() => service.update({ ui_language: 'cs', reminder_time: 'nope' }));
    expect(error).toMatchObject({ code: 'settings_invalid', params: { key: 'reminder_time', value: 'nope' } });
    expect(store.getAll()).toEqual({});
  });

  it('rejects unknown keys', () => {
    const error = errorOf(() => new SettingsService(new InMemoryKeyValueStore()).update({ api_key: 'secret' }));
    expect(error).toMatchObject({ code: 'settings_unknown_key', params: { key: 'api_key' } });
  });

  it('writes inside the lock', () => {
    let runs = 0;
    const lock: Lock = { run: (fn) => (runs++, fn()) };
    new SettingsService(new InMemoryKeyValueStore(), lock).update({ ui_language: 'cs' });
    expect(runs).toBe(1);
  });
});

describe('prompt settings', () => {
  it('default to the built-in templates, refuse an empty or too long one and fall back to the default', () => {
    expect(parseSettings({}).settings.ai_prompt_cover_letter).toMatch(/at most 250 words/);
    expect(parseSettings({ ai_prompt_match_job: 'Evaluate {{job_id}}' }).settings.ai_prompt_match_job).toBe('Evaluate {{job_id}}');
    const empty = parseSettings({ ai_prompt_other: '  ' });
    expect(empty.settings.ai_prompt_other).toMatch(/the sheet Documents/);
    expect(empty.warnings).toMatchObject([{ code: 'setting_invalid', params: { key: 'ai_prompt_other' } }]);
    expect(parseSettings({ ai_prompt_answer_question: 'x'.repeat(PROMPT_MAX + 1) }).warnings).toHaveLength(1);
  });
});

describe('SettingsService status_styles', () => {
  it('stores valid styles and rejects invalid ones without writing', () => {
    const store = new InMemoryKeyValueStore();
    const service = new SettingsService(store);
    expect(service.update({ status_styles: '{"offer":{"color":"#15803d"}}' }).status_styles).toEqual({ offer: { color: '#15803d' } });
    expect(errorOf(() => service.update({ status_styles: '{"offer":{"color":"green"}}' }))).toMatchObject({ code: 'settings_invalid', params: { key: 'status_styles' } });
    expect(store.getAll().status_styles).toBe('{"offer":{"color":"#15803d"}}');
  });
});

describe('result notices setting', () => {
  it('parses result_notices, on by default', () => {
    expect(parseSettings({}).settings.result_notices).toBe(true);
    expect(parseSettings({ result_notices: 'FALSE' }).settings.result_notices).toBe(false);
    expect(parseSettings({ result_notices: 'maybe' }).warnings).toHaveLength(1);
  });
});

describe('availability settings', () => {
  it('refuse bad hours, duplicates, a non-boolean and an unknown rule', () => {
    for (const hours of ['', 'x', '1.5', '-1', '8,8', '8,,24']) {
      expect(parseSettings({ availability_check_hours: hours }).warnings, hours).toHaveLength(1);
    }
    expect(parseSettings({ availability_check_enabled: 'yes' }).warnings).toHaveLength(1);
    expect(parseSettings({ availability_immediate_rules: 'offline_text,nonsense' }).warnings).toHaveLength(1);
    expect(parseSettings({ availability_immediate_rules: '' }).settings.availability_immediate_rules).toEqual([]);
  });
});

describe('import_job prompt setting', () => {
  it('defaults to a prompt with the placeholders and warns on an empty value', () => {
    const { settings } = parseSettings({});
    expect(settings.ai_prompt_import_job).toBe(SETTINGS_DEFAULTS.ai_prompt_import_job);
    expect(settings.ai_prompt_import_job).toContain('{{job_id}}');
    expect(settings.ai_prompt_import_job).toContain('{{task_id}}');
    expect(settings.ai_prompt_import_job).toContain('{{url}}');
    const empty = parseSettings({ ai_prompt_import_job: '  ' });
    expect(empty.settings.ai_prompt_import_job).toBe(SETTINGS_DEFAULTS.ai_prompt_import_job);
    expect(empty.warnings).toMatchObject([{ code: 'setting_invalid', params: { key: 'ai_prompt_import_job' } }]);
  });
});

describe('menu refresh settings', () => {
  it('default to 60 and 15 seconds', () => {
    const { settings, warnings } = parseSettings({});
    expect(settings).toMatchObject({ menu_refresh_seconds: 60, menu_refresh_busy_seconds: 15 });
    expect(warnings).toEqual([]);
    expect(SETTINGS_DEFAULTS).toMatchObject({ menu_refresh_seconds: '60', menu_refresh_busy_seconds: '15' });
  });

  it('accept 0, 5 and 3600', () => {
    for (const value of ['0', '5', '3600', ' 30 ']) {
      const { settings, warnings } = parseSettings({ menu_refresh_seconds: value, menu_refresh_busy_seconds: value });
      expect(warnings, value).toEqual([]);
      expect(settings.menu_refresh_seconds).toBe(Number(value));
      expect(settings.menu_refresh_busy_seconds).toBe(Number(value));
    }
  });

  it('refuse 4, 3601, text, decimals and empty with one warning and the default', () => {
    for (const value of ['4', '3601', 'abc', '1.5', '', '-5']) {
      const { settings, warnings } = parseSettings({ menu_refresh_seconds: value });
      expect(warnings, value).toEqual([{ code: 'setting_invalid', params: { key: 'menu_refresh_seconds', value } }]);
      expect(settings.menu_refresh_seconds).toBe(60);
    }
    expect(parseSettings({ menu_refresh_busy_seconds: '2' }).settings.menu_refresh_busy_seconds).toBe(15);
  });

  it('update refuses an invalid value and writes nothing', () => {
    const store = new InMemoryKeyValueStore();
    const service = new SettingsService(store);
    expect(errorOf(() => service.update({ menu_refresh_seconds: '4' }))).toMatchObject({ code: 'settings_invalid', params: { key: 'menu_refresh_seconds' } });
    expect(store.getAll().menu_refresh_seconds).toBeUndefined();
    expect(service.update({ menu_refresh_seconds: '0' }).menu_refresh_seconds).toBe(0);
  });
});

describe('history_max_versions', () => {
  it('defaults to 50', () => {
    expect(parseSettings({}).settings.history_max_versions).toBe(50);
    expect(SETTINGS_DEFAULTS.history_max_versions).toBe('50');
  });

  it.each(['1', '50', '1000'])('accepts %s', (value) => {
    expect(new SettingsService(new InMemoryKeyValueStore()).update({ history_max_versions: value }).history_max_versions).toBe(Number(value));
  });

  it.each(['0', '1001', 'abc', '5.5', '', '-3'])('rejects %s', (value) => {
    const error = errorOf(() => new SettingsService(new InMemoryKeyValueStore()).update({ history_max_versions: value }));
    expect(error).toMatchObject({ code: 'settings_invalid', params: { key: 'history_max_versions', value } });
  });
});

describe('document languages setting', () => {
  it('defaults to English and Czech', () => {
    expect(parseSettings({}).settings.document_languages).toEqual(['en', 'cs']);
  });

  it('always holds the default document language', () => {
    const { settings, warnings } = parseSettings({ default_document_language: 'cs', document_languages: 'en,de' });
    expect(settings.document_languages).toEqual(['cs', 'en', 'de']);
    expect(warnings).toEqual([]);
  });

  it('falls back to the default with a warning when a language is unknown', () => {
    const { settings, warnings } = parseSettings({ document_languages: 'en,klingon' });
    expect(settings.document_languages).toEqual(['en', 'cs']);
    expect(warnings).toMatchObject([{ code: 'setting_invalid', params: { key: 'document_languages' } }]);
  });

  it('has a default prompt for translating a document', () => {
    const prompt = parseSettings({}).settings.ai_prompt_translate_document;
    expect(prompt).toContain('{{source_document_id}}');
    expect(prompt).toContain('{{language}}');
  });
});
