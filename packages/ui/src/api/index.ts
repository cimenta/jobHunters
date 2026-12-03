import type { ConfirmInput as ConfirmEmailInput, CustomLoadResult, AiTask, AiTaskRow, HistoryEntry, HistoryList, ImportResult, JobRemoveResult, JobStatusStyles, MenuCounts, RemoveResult, Settings } from '@jobhunters/core';
import { call } from './client';
import type {
  AppInfo, Application, ApplicationDetail, ApplicationRow, ApplicationDocument, AppWarning, Communication, Company, CompanyDetail, CompanyRow,
  CalendarData, CreateApplicationResult, Email, EmailRow, SearchResult, SearchType, PrepareResult, TestApplicationResult, TestJobResult, SetupResult, SetupStatus, EmailDetail, ParseSummary, Dashboard, DocumentView, Job, JobDetail, JobPreview, JobRow, Profile, Question, Reminder, RefreshResult, SaveResult, Template, AvailabilityCheck,
} from './types';

export type JobOverrides = Partial<{
  title: string; company: string; location: string; salary_min: number | null; salary_max: number | null; salary_currency: string;
  salary_period: string; employment_type: string; is_gig: boolean; is_remote: boolean; is_hybrid: boolean; description: string; language: string; notes: string;
  contact_person: string; gig_shift: string; gig_priority: boolean; is_contract: boolean;
}>;

export interface CommunicationInput {
  kind?: string;
  direction: string;
  /** Not given for an entry after a meeting. */
  channel?: string;
  summary?: string;
  details?: string;
  datetime?: string;
}

/** One function per API method of the backend, so screens never spell method names. */
export const api = {
  getAppInfo: () => call<AppInfo>('getAppInfo'),
  getSettings: () => call<{ settings: Settings; warnings: AppWarning[] }>('getSettings'),
  updateSettings: (patch: Record<string, string>) => call<Settings>('updateSettings', patch),
  resetPrompts: () => call<Settings>('resetPrompts'),
  listHistory: (key: string) => call<HistoryList>('listHistory', { key }),
  updateHistoryEntry: (id: string, patch: { comment?: string; pinned?: boolean }) => call<HistoryEntry>('updateHistoryEntry', { id, ...patch }),
  deleteHistoryEntry: (id: string) => call<null>('deleteHistoryEntry', { id }),
  restoreHistory: (key: string, id: string) => call<Settings>('restoreHistory', { key, id }),
  getSetupStatus: () => call<SetupStatus>('getSetupStatus'),
  runSetup: () => call<SetupResult>('runSetup'),
  getProfile: () => call<Profile>('getProfile'),
  updateProfile: (patch: Partial<Profile>) => call<Profile>('updateProfile', patch),
  listTemplates: () => call<Template[]>('listTemplates'),
  addTemplate: (input: { type: string; language: string; name: string; docUrl: string }) => call<Template>('addTemplate', input),

  getDashboard: () => call<Dashboard>('getDashboard'),
  getMenuCounts: () => call<MenuCounts>('getMenuCounts'),

  listJobs: () => call<JobRow[]>('listJobs'),
  getJob: (id: string) => call<JobDetail>('getJob', { id }),
  saveJobStatuses: (styles: JobStatusStyles) => call<JobStatusStyles>('saveJobStatuses', { styles }),
  checkJobAvailability: (id: string) => call<AvailabilityCheck>('checkJobAvailability', { id }),
  refreshJob: (id: string) => call<RefreshResult>('refreshJob', { id }),
  updateJob: (id: string, patch: { notes?: string; is_gig?: boolean; is_remote?: boolean; is_hybrid?: boolean; is_contract?: boolean; contact_person?: string; no_reason?: string; gig_shift?: string; gig_priority?: boolean; salary_min?: string; salary_max?: string; salary_currency?: string; salary_period?: string; location?: string; url?: string; status?: string }) => call<Job>('updateJob', { id, ...patch }),
  requestJobMatch: (id: string) => call<AiTask>('requestJobMatch', { id }),
  requestDocumentAi: (documentId: string, notes: string) => call<AiTask>('requestDocumentAi', { documentId, notes }),
  translateDocument: (documentId: string, language: string, notes = '') => call<{ document: DocumentView; task: AiTask }>('translateDocument', { documentId, language, notes }),
  requestTranslationAi: (documentId: string, notes = '') => call<AiTask>('requestTranslationAi', { documentId, notes }),
  requestQuestionAi: (questionId: string, notes: string) => call<AiTask>('requestQuestionAi', { questionId, notes }),
  requestQuestionsAi: (applicationId: string) => call<AiTask[]>('requestQuestionsAi', { applicationId }),
  listAiTasks: () => call<AiTaskRow[]>('listAiTasks'),
  removeAiTask: (id: string) => call<null>('removeAiTask', { id }),
  cancelAiTask: (id: string) => call<null>('cancelAiTask', { id }),
  previewJob: (input: { url: string; text?: string }) => call<JobPreview>('previewJob', input),
  importJob: (url: string) => call<ImportResult>('importJob', { url }),
  importAiJob: (url: string, notes = '') => call<ImportResult>('importAiJob', { url, notes }),
  deleteJob: (id: string, trashFolder: boolean) => call<JobRemoveResult>('deleteJob', { id, trashFolder }),
  fetchJobViaReader: (url: string) => call<{ status: number; html: string }>('fetchJobViaReader', { url }),
  customLoadJob: (url: string) => call<CustomLoadResult>('customLoadJob', { url }),
  saveJob: (input: { url: string; text?: string; html?: string; overrides?: JobOverrides }) => call<SaveResult>('saveJob', input),

  search: (query: string, options: { types?: SearchType[]; limit?: number } = {}) => call<SearchResult>('search', { query, ...options }),
  getCalendar: () => call<CalendarData>('getCalendar'),
  listEmails: () => call<EmailRow[]>('listEmails'),
  getEmail: (id: string) => call<Email>('getEmail', { id }),
  parseEmails: () => call<ParseSummary>('parseEmails'),
  parseEmail: (id: string) => call<EmailDetail>('parseEmail', { id }),
  getEmailDetail: (id: string) => call<EmailDetail>('getEmailDetail', { id }),
  confirmEmail: (input: ConfirmEmailInput & { id: string }) => call<Communication>('confirmEmail', input),
  ignoreEmail: (id: string) => call<Email>('ignoreEmail', { id }),
  restoreEmail: (id: string) => call<Email>('restoreEmail', { id }),
  archiveEmail: (id: string) => call<Email>('archiveEmail', { id }),
  unarchiveEmail: (id: string) => call<Email>('unarchiveEmail', { id }),
  deleteEmail: (id: string) => call<null>('deleteEmail', { id }),
  relinkEmail: (id: string, target: { applicationId: string } | { jobId: string }) => call<Email>('relinkEmail', { id, ...target }),
  listCompanies: () => call<CompanyRow[]>('listCompanies'),
  getCompany: (id: string) => call<CompanyDetail>('getCompany', { id }),
  updateCompany: (id: string, patch: { name?: string; website?: string; notes?: string }) => call<Company>('updateCompany', { id, ...patch }),

  listApplications: () => call<ApplicationRow[]>('listApplications'),
  getApplication: (id: string) => call<ApplicationDetail>('getApplication', { id }),
  updateApplication: (id: string, patch: { salary?: string; interview_prep?: string }) => call<Application>('updateApplication', { id, ...patch }),
  prepareApplication: (jobId: string) => call<PrepareResult>('prepareApplication', { jobId }),
  createTestJob: () => call<TestJobResult>('createTestJob'),
  createTestJobWithApplication: () => call<TestApplicationResult>('createTestJobWithApplication'),
  createApplication: (input: { jobId: string; language?: string; fromApplicationId?: string; salary?: string }) => call<CreateApplicationResult>('createApplication', input),
  moveJob: (id: string, to: string, index: number) => call<Job>('moveJob', { id, to, index }),
  moveApplication: (id: string, to: string, index: number, remindAt?: string) => call<ApplicationRow>('moveApplication', remindAt === undefined ? { id, to, index } : { id, to, index, remindAt }),
  setApplicationStatus: (id: string, to: string, remindAt?: string) => call<unknown>('setApplicationStatus', remindAt === undefined ? { id, to } : { id, to, remindAt }),

  deleteApplication: (id: string, trashFolder: boolean) => call<RemoveResult>('deleteApplication', { id, trashFolder }),
  addApplicationDocument: (applicationId: string, templateId: string) => call<ApplicationDocument>('addApplicationDocument', { applicationId, templateId }),
  exportDocumentPdf: (id: string) => call<DocumentView>('exportDocumentPdf', { id }),
  previewDocument: (id: string) => call<{ html: string }>('previewDocument', { id }),

  addQuestion: (applicationId: string, question: string, maxSentences?: number | null) => call<Question>('addQuestion', { applicationId, question, maxSentences }),
  answerQuestion: (id: string, answer: string) => call<Question>('answerQuestion', { id, answer }),
  updateQuestion: (id: string, patch: { question?: string; maxSentences?: number | null }) => call<Question>('updateQuestion', { id, ...patch }),
  removeQuestion: (id: string) => call<null>('removeQuestion', { id }),

  addCommunication: (applicationId: string, input: CommunicationInput) => call<Communication>('addCommunication', { applicationId, ...input }),
  updateCommunication: (id: string, patch: Partial<CommunicationInput>) => call<Communication>('updateCommunication', { id, ...patch }),
  addJobCommunication: (jobId: string, input: CommunicationInput) => call<Communication>('addCommunication', { jobId, ...input }),
  removeCommunication: (id: string) => call<null>('removeCommunication', { id }),

  addReminder: (applicationId: string, dueAt: string, text: string) => call<Reminder>('addReminder', { applicationId, dueAt, text }),
  completeReminder: (id: string) => call<Reminder>('completeReminder', { id }),
  dismissReminder: (id: string) => call<Reminder>('dismissReminder', { id }),
  postponeReminder: (id: string, dueAt: string) => call<Reminder>('postponeReminder', { id, dueAt }),
};
