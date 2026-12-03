import { fileIdFromUrl, sanitizeFolderName, type DriveGateway } from '../drive';
import { NotFoundError, ValidationError } from '../errors';
import { isLocale, t, type Locale } from '../i18n';
import { documentLanguage, isDocumentLanguage } from '../languages';
import type { Repository } from '../repository';
import type { Application, ApplicationDocument, Company, Job } from '../types';

/** `translate_to`: the languages the document can still be translated to (see missingLanguages). */
export type DocumentView = ApplicationDocument & { pdf_stale: boolean; translate_to: string[] };

export interface DocumentServiceDeps {
  documents: Repository<ApplicationDocument>;
  applications: Repository<Application>;
  drive: DriveGateway;
  jobs: Repository<Job>;
  companies: Repository<Company>;
  /** Full name from Settings → Profile; '' when not filled in. */
  profileName: () => string;
  /** The languages a document may be translated to (Settings, General, Language). */
  languages: () => string[];
  newId: () => string;
  /** ISO 8601 date-time. */
  now: () => string;
}

/**
 * The preview is shown in a sandboxed frame by the UI; this is the second line of defence. Formatting and
 * <style> survive, anything that can run code or navigate away does not.
 */
export function sanitizeDocHtml(html: string): string {
  return html
    .replace(/<(script|iframe|object|embed|noscript|form)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?(script|iframe|object|embed|noscript|form|input|button|link|meta|base)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src|action|formaction|xlink:href)\s*=\s*("|')?\s*(javascript|vbscript|data:text\/html)[^"'>\s]*("|')?/gi, '$1="#"');
}

/** Name of the downloaded PDF: `<Full name> – <Type> – <Company> – <Job title>`; empty parts are left out. */
export function pdfFileName(input: { type: string; fullName: string; company: string; title: string; language: Locale }): string {
  const parts = [input.fullName, t(`document.type.${input.type}`, {}, input.language), input.company, input.title]
    .map((part) => part.trim())
    .filter((part) => part !== '');
  return sanitizeFolderName(parts.join(' – '));
}

const asLocale = (value: string): Locale => (isLocale(value) ? value : 'en');

export class DocumentService {
  constructor(private readonly deps: DocumentServiceDeps) {}

  list(applicationId: string): DocumentView[] {
    return this.deps.documents.list().filter((doc) => doc.application_id === applicationId).map((doc) => this.view(doc));
  }

  exportPdf(documentId: string): DocumentView {
    const { documents, applications, drive, jobs, companies, profileName, now } = this.deps;
    const doc = this.require(documentId);
    const application = applications.get(doc.application_id);
    if (!application) throw new NotFoundError('application_not_found', `Application ${doc.application_id} not found`, { id: doc.application_id });
    const folderId = fileIdFromUrl(application.folder_url);
    if (folderId === '') {
      throw new ValidationError('application_folder_missing', `Application ${application.id} has no folder`, { id: application.id });
    }
    const job = jobs.get(application.job_id);
    const company = job ? companies.get(job.company_id) : undefined;
    const language = documentLanguage(doc, application);
    const base = pdfFileName({
      type: doc.type, fullName: profileName(), company: company?.name ?? '', title: job?.title ?? '',
      language: asLocale(language),
    });
    // A language without its own catalog would give the same name as English: the code tells the files apart.
    const name = isLocale(language) ? base : `${base} [${language}]`;
    const pdf = drive.exportPdf(fileIdFromUrl(doc.doc_url), folderId, name, fileIdFromUrl(doc.pdf_url));
    return this.view(documents.update(doc.id, { pdf_url: pdf.url, pdf_exported_at: now() }));
  }

  /** The document this one was translated from, all the way back to the first one. */
  private root(doc: ApplicationDocument): ApplicationDocument {
    let current = doc;
    for (let depth = 0; current.source_id !== '' && depth < 20; depth++) {
      const next = this.deps.documents.get(current.source_id);
      if (!next) break;
      current = next;
    }
    return current;
  }

  /**
   * The languages the document can still be translated to: the allowed languages that neither the document nor
   * its translations (or the document it is a translation of, and that one's translations) are written in.
   */
  missingLanguages(documentId: string): string[] {
    return this.missingFor(this.require(documentId));
  }

  private missingFor(doc: ApplicationDocument): string[] {
    const application = this.deps.applications.get(doc.application_id);
    if (!application) return [];
    const root = this.root(doc);
    const taken = new Set(
      this.deps.documents.list()
        .filter((other) => other.application_id === doc.application_id && this.root(other).id === root.id)
        .map((other) => documentLanguage(other, application)),
    );
    return this.deps.languages().filter((language) => !taken.has(language));
  }

  /**
   * A translation is one more document: a copy of the Google Doc in the folder of the application, with the target
   * language and a link to the document it comes from. The text is translated later by an AI task; the original stays.
   */
  createTranslation(sourceId: string, language: string): DocumentView {
    const { documents, applications, drive, newId, now } = this.deps;
    const source = this.require(sourceId);
    const application = applications.get(source.application_id);
    if (!application) throw new NotFoundError('application_not_found', `Application ${source.application_id} not found`, { id: source.application_id });
    if (!isDocumentLanguage(language) || !this.deps.languages().includes(language)) {
      throw new ValidationError('language_not_allowed', `Language ${language} is not allowed`, { language });
    }
    if (!this.missingLanguages(sourceId).includes(language)) {
      throw new ValidationError('translation_exists', `The document already exists in ${language}`, { language });
    }
    const folderId = fileIdFromUrl(application.folder_url);
    if (folderId === '') {
      throw new ValidationError('application_folder_missing', `Application ${application.id} has no folder`, { id: application.id });
    }
    const base = `${t(`document.type.${source.type}`, {}, asLocale(language))} – ${application.label}`;
    const name = isLocale(language) ? base : `${base} [${language}]`;
    const copy = drive.copyDocument(fileIdFromUrl(source.doc_url), name, folderId);
    const timestamp = now();
    const created = documents.insert({
      id: newId(), application_id: application.id, type: source.type, doc_url: copy.url, pdf_url: '',
      template_id: source.template_id, created_at: timestamp, pdf_exported_at: '', language, source_id: source.id,
    });
    applications.update(application.id, { last_activity_at: timestamp });
    return this.view(created);
  }

  previewHtml(documentId: string): string {
    const doc = this.require(documentId);
    return sanitizeDocHtml(this.deps.drive.exportHtml(fileIdFromUrl(doc.doc_url)));
  }

  private require(documentId: string): ApplicationDocument {
    const doc = this.deps.documents.get(documentId);
    if (!doc) throw new NotFoundError('document_not_found', `Document ${documentId} not found`, { id: documentId });
    return doc;
  }

  private view(doc: ApplicationDocument): DocumentView {
    return { ...doc, pdf_stale: this.isStale(doc), translate_to: this.missingFor(doc) };
  }

  /** A deleted or unreadable Doc must not break the list, so a failed lookup counts as "not stale". */
  private isStale(doc: ApplicationDocument): boolean {
    if (doc.pdf_url === '' || doc.pdf_exported_at === '') return false;
    try {
      return this.deps.drive.lastModified(fileIdFromUrl(doc.doc_url)) > doc.pdf_exported_at;
    } catch {
      return false;
    }
  }
}
