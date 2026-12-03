<script lang="ts">
  import { driveDownloadUrl, type AiTask } from '@jobhunters/core';
  import { api } from '../../api';
  import type { ApplicationDetail, DocumentView } from '../../api/types';
  import Badge from '../../components/Badge.svelte';
  import Button from '../../components/Button.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Field from '../../components/Field.svelte';
  import Icon from '../../components/Icon.svelte';
  import { formatDate } from '../../lib/format';
  import { tr } from '../../lib/i18n.svelte';
  import { documentTypeLabel, languageLabel } from '../../lib/labels';
  import { invalidate } from '../../state/invalidate.svelte';
  import { notifyError } from '../../lib/notify';
  import { toast } from '../../state/toast.svelte';

  let { detail }: { detail: ApplicationDetail } = $props();

  let notes = $state<Record<string, string>>({});
  let previewId = $state<string>();
  let previewHtml = $state('');
  let adding = $state(false);
  let templates = $state<{ id: string; name: string; type: string }[]>([]);
  let templateId = $state('');

  async function togglePreview(doc: DocumentView): Promise<void> {
    if (previewId === doc.id) {
      previewId = undefined;
      return;
    }
    const { html } = await api.previewDocument(doc.id);
    previewHtml = html;
    previewId = doc.id;
  }

  /** The documents whose PDF is being exported; the button waits, so a double click does not start a second export. */
  let exporting = $state<string[]>([]);

  async function exportPdf(doc: DocumentView): Promise<void> {
    if (exporting.includes(doc.id)) return;
    exporting = [...exporting, doc.id];
    try {
      await api.exportDocumentPdf(doc.id);
      toast.success(tr('ui.docs.pdfExported', { name: documentTypeLabel(doc.type) }));
      invalidate();
    } catch (error) {
      notifyError(error);
    } finally {
      exporting = exporting.filter((id) => id !== doc.id);
    }
  }

  /** The newest AI task that writes this document. */
  function taskOf(doc: DocumentView): AiTask | undefined {
    return detail.tasks.find((task) => task.target_type === 'document' && task.target_id === doc.id);
  }

  async function toggleAi(doc: DocumentView, checked: boolean): Promise<void> {
    const task = taskOf(doc);
    try {
      if (checked) {
        await api.requestDocumentAi(doc.id, notes[doc.id] ?? '');
        toast.success(tr('ui.docs.aiRequested', { name: documentTypeLabel(doc.type) }));
      } else if (task?.status === 'pending') {
        await api.cancelAiTask(task.id);
        toast.success(tr('ui.docs.aiCancelled', { name: documentTypeLabel(doc.type) }));
      }
    } catch (error) {
      notifyError(error);
    } finally {
      invalidate();
    }
  }

  function aiStatus(task: AiTask): string {
    switch (task.status) {
      case 'pending':
        return tr('ui.docs.aiPending');
      case 'in_progress':
        return tr('ui.tasks.status.in_progress');
      case 'done':
        return tr('ui.tasks.status.done');
      case 'needs_input':
        return tr('ui.tasks.status.needs_input');
      default:
        return tr('ui.tasks.status.failed');
    }
  }

  /** The documents in a tree: every original with its translations right under it. */
  const entries = $derived.by(() => {
    const docs = detail.documents;
    const ids = new Set(docs.map((doc) => doc.id));
    const children = new Map<string, DocumentView[]>();
    for (const doc of docs) {
      if (doc.source_id !== '' && ids.has(doc.source_id)) children.set(doc.source_id, [...(children.get(doc.source_id) ?? []), doc]);
    }
    const out: { doc: DocumentView; child: boolean; translated: boolean }[] = [];
    const walk = (doc: DocumentView, child: boolean): void => {
      const own = children.get(doc.id) ?? [];
      out.push({ doc, child, translated: own.length > 0 });
      for (const next of own) walk(next, true);
    };
    for (const doc of docs) if (doc.source_id === '' || !ids.has(doc.source_id)) walk(doc, false);
    return out;
  });

  function languageOf(doc: DocumentView): string {
    return doc.language !== '' ? doc.language : detail.application.language;
  }

  function sourceOf(doc: DocumentView): DocumentView | undefined {
    return doc.source_id === '' ? undefined : detail.documents.find((other) => other.id === doc.source_id);
  }

  /** A translation whose task has not finished well yet: the copy is not final. */
  function unfinishedTranslation(doc: DocumentView, task: AiTask | undefined): boolean {
    return doc.source_id !== '' && task?.type === 'translate_document' && task.status !== 'done';
  }

  let translating = $state<DocumentView | undefined>();
  let translateLanguage = $state('');
  let translateNotes = $state('');
  let translateBusy = $state(false);

  function openTranslate(doc: DocumentView): void {
    translating = doc;
    translateLanguage = doc.translate_to[0] ?? '';
    translateNotes = '';
  }

  async function translate(): Promise<void> {
    if (!translating || translateLanguage === '' || translateBusy) return;
    translateBusy = true;
    try {
      await api.translateDocument(translating.id, translateLanguage, translateNotes);
      toast.success(tr('ui.docs.translateRequested', { language: languageLabel(translateLanguage) }));
      translating = undefined;
      invalidate();
    } catch (error) {
      notifyError(error);
    } finally {
      translateBusy = false;
    }
  }

  async function retryTranslation(doc: DocumentView): Promise<void> {
    try {
      await api.requestTranslationAi(doc.id);
      toast.success(tr('ui.docs.translateRetried'));
    } catch (error) {
      notifyError(error);
    } finally {
      invalidate();
    }
  }

  async function openAdd(): Promise<void> {
    templates = await api.listTemplates();
    templateId = templates[0]?.id ?? '';
    adding = true;
  }

  async function add(): Promise<void> {
    await api.addApplicationDocument(detail.application.id, templateId);
    toast.success(tr('ui.docs.added', { name: templates.find((template) => template.id === templateId)?.name ?? '', label: detail.application.label }));
    adding = false;
    invalidate();
  }
</script>

<div class="stack" data-ui="documents">
  <div><Button ui="documents.add" onclick={openAdd}><Icon name="plus" size={18} />{tr('ui.docs.add')}</Button></div>

  {#if detail.documents.length === 0}
    <EmptyState ui="documents.empty" icon="file" title={tr('ui.docs.empty')} />
  {:else}
    <ul class="list">
      {#each entries as { doc, child, translated } (doc.id)}
        {@const task = taskOf(doc)}
        {@const active = task?.status === 'pending' || task?.status === 'in_progress'}
        <li class="list-item doc" class:child data-ui="doc.{doc.id}">
          <div class="head">
            <strong class="grow">{documentTypeLabel(doc.type)}</strong>
            <Badge ui="doc.{doc.id}.language" text={languageLabel(languageOf(doc))} color="var(--surface-2)" textColor="var(--text)" />
            {#if child}<Badge ui="doc.{doc.id}.kind" text={tr('ui.docs.translationBadge')} color="var(--surface-2)" textColor="var(--text)" />{:else if translated}<Badge ui="doc.{doc.id}.kind" text={tr('ui.docs.original')} color="var(--surface-2)" textColor="var(--text)" />{/if}
            {#if unfinishedTranslation(doc, task)}<Badge ui="doc.{doc.id}.translating" text={task?.status === 'failed' || task?.status === 'needs_input' ? aiStatus(task) : tr('ui.docs.translating')} color={task?.status === 'failed' ? 'var(--danger-soft)' : 'var(--warning-soft)'} textColor="var(--text)" />{/if}
            {#if doc.pdf_stale}<Badge ui="doc.{doc.id}.pdf-stale" text={tr('ui.docs.pdfStale')} title={tr('ui.docs.pdfStaleTip')} color="var(--warning-soft)" textColor="var(--text)" />{/if}
          </div>
          {#if sourceOf(doc)}
            {@const source = sourceOf(doc)!}
            <span class="muted small" data-ui="doc.{doc.id}.source">{tr('ui.docs.translatedFrom', { name: documentTypeLabel(source.type), language: languageLabel(languageOf(source)) })}</span>
          {/if}
          <div class="actions">
            <a data-ui="doc.{doc.id}.doc-link" href={doc.doc_url} target="_blank" rel="noopener noreferrer" class="row"><Icon name="external" size={16} />{tr('ui.docs.openDoc')}</a>
            <Button ui="doc.preview.{doc.id}" onclick={() => togglePreview(doc)}>{previewId === doc.id ? tr('ui.docs.hidePreview') : tr('ui.docs.preview')}</Button>
            <Button ui="doc.export.{doc.id}" loading={exporting.includes(doc.id)} onclick={() => exportPdf(doc)}><Icon name="file" size={16} />{tr('ui.docs.exportPdf')}</Button>
            {#if doc.translate_to.length > 0 && !active}
              <Button ui="doc.translate.{doc.id}" onclick={() => openTranslate(doc)}><Icon name="globe" size={16} />{tr('ui.docs.translate')}</Button>
            {/if}
            {#if doc.pdf_url !== ''}
              <Button ui="doc.{doc.id}.pdf-link" href={driveDownloadUrl(doc.pdf_url)} target="_top" rel="noopener"><Icon name="download" size={16} />{tr('ui.docs.downloadPdf')}</Button>
              <span class="muted small">{formatDate(doc.pdf_exported_at)}</span>
            {/if}
          </div>
          {#if unfinishedTranslation(doc, task) && task}
            <div class="ai" data-ui="doc.translation.{doc.id}">
              <div class="row wrap" data-ui="doc.translation.status.{doc.id}">
                <Badge text={tr('ui.docs.translateStatus', { status: aiStatus(task) })} color={task.status === 'failed' ? 'var(--danger-soft)' : task.status === 'needs_input' ? 'var(--warning-soft)' : 'var(--surface-2)'} textColor="var(--text)" />
                <Button variant="ghost" ui="doc.translation.refresh.{doc.id}" onclick={invalidate}><Icon name="refresh" size={16} />{tr('ui.match.refresh')}</Button>
                {#if task.status === 'failed' || task.status === 'needs_input'}
                  <Button ui="doc.translation.retry.{doc.id}" onclick={() => retryTranslation(doc)}>{tr('ui.docs.translateRetry')}</Button>
                {/if}
              </div>
              {#if task.ai_note !== ''}<p class="muted small note">{task.ai_note}</p>{/if}
            </div>
          {:else}
          <div class="ai" data-ui="doc.ai.{doc.id}">
            <!-- A div, not a label: only a click on the box itself queues the AI task, never a click on its text. -->
            <div class="check">
              <input data-ui="doc.{doc.id}.ai-toggle" type="checkbox" aria-label={tr('ui.docs.ai')} checked={active} disabled={task?.status === 'in_progress'} onchange={(event) => toggleAi(doc, event.currentTarget.checked)} />
              <span data-ui="doc.{doc.id}.ai-toggle.text">{tr('ui.docs.ai')}</span>
            </div>
            {#if !active}
              <textarea data-ui="doc.{doc.id}.ai-notes" class="input" rows="2" aria-label={tr('ui.docs.aiNotes')} placeholder={tr('ui.docs.aiNotes')} bind:value={notes[doc.id]}></textarea>
            {/if}
            {#if task}
              <div class="row wrap" data-ui="doc.ai.status.{doc.id}">
                <Badge text={aiStatus(task)} color={task.status === 'done' ? 'var(--success-soft)' : task.status === 'failed' ? 'var(--danger-soft)' : task.status === 'needs_input' ? 'var(--warning-soft)' : 'var(--surface-2)'} textColor="var(--text)" />
                {#if task.completed_at !== ''}<span class="muted small">{tr('ui.docs.aiProcessed', { date: formatDate(task.completed_at) })}</span>{/if}
                <Button variant="ghost" ui="doc.ai.refresh.{doc.id}" onclick={invalidate}><Icon name="refresh" size={16} />{tr('ui.match.refresh')}</Button>
              </div>
              {#if task.ai_note !== ''}<p class="muted small note">{task.ai_note}</p>{/if}
            {/if}
          </div>
          {/if}
          {#if previewId === doc.id}
            <iframe class="preview" data-ui="doc.frame.{doc.id}" title={tr('ui.docs.previewFrame')} sandbox="" srcdoc={previewHtml}></iframe>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<Dialog open={adding} title={tr('ui.docs.add')} onclose={() => (adding = false)} ui="add-document-dialog">
  {#if templates.length === 0}
    <p class="muted">{tr('ui.docs.noTemplates')}</p>
  {:else}
    <Field label={tr('ui.docs.template')} for="doc-template">
      <select data-ui="add-document.template" id="doc-template" class="input" bind:value={templateId}>
        {#each templates as template (template.id)}
          <option value={template.id}>{template.name} ({documentTypeLabel(template.type)})</option>
        {/each}
      </select>
    </Field>
  {/if}
  {#snippet footer()}
    <Button ui="add-document.cancel" onclick={() => (adding = false)}>{tr('ui.cancel')}</Button>
    <Button variant="primary" ui="add-document.submit" disabled={templateId === ''} onclick={add}>{tr('ui.add')}</Button>
  {/snippet}
</Dialog>

<Dialog open={translating !== undefined} title={tr('ui.docs.translateTitle')} onclose={() => (translating = undefined)} ui="translate-dialog">
  {#if translating}
    <p class="muted small" data-ui="translate.source">{documentTypeLabel(translating.type)} · {languageLabel(languageOf(translating))}</p>
    <Field label={tr('ui.docs.translateTo')} for="translate-language">
      <select data-ui="translate.language" id="translate-language" class="input" bind:value={translateLanguage}>
        {#each translating.translate_to as code (code)}
          <option value={code}>{languageLabel(code)}</option>
        {/each}
      </select>
    </Field>
    <Field label={tr('ui.docs.translateNotes')} for="translate-notes">
      <textarea data-ui="translate.notes" id="translate-notes" class="input" rows="2" placeholder={tr('ui.docs.translateNotesHint')} bind:value={translateNotes}></textarea>
    </Field>
    <p class="muted small">{tr('ui.docs.translateInfo')}</p>
  {/if}
  {#snippet footer()}
    <Button ui="translate.cancel" onclick={() => (translating = undefined)}>{tr('ui.cancel')}</Button>
    <Button variant="primary" ui="translate.submit" loading={translateBusy} disabled={translateLanguage === ''} onclick={translate}>{tr('ui.docs.translateSubmit')}</Button>
  {/snippet}
</Dialog>

<style>
  .doc { flex-direction: column; align-items: stretch; }
  .child { margin-left: var(--space-5); position: relative; }
  .child::before { content: ''; position: absolute; left: calc(-1 * var(--space-4)); top: calc(-1 * var(--space-2)); bottom: 50%; width: var(--space-3); border-left: 2px solid var(--border); border-bottom: 2px solid var(--border); border-bottom-left-radius: var(--radius-s); }
  .head, .actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
  .note { white-space: pre-wrap; margin: 0; }
  .ai { display: flex; flex-direction: column; gap: var(--space-2); }
  .check { display: flex; align-items: center; gap: var(--space-2); min-height: var(--tap); }
  .preview { width: 100%; height: 420px; background: #fff; border: 1px solid var(--border); border-radius: var(--radius-s); }
</style>
