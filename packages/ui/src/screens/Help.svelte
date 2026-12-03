<script lang="ts">
  import Card from '../components/Card.svelte';
  import Screenshot from '../components/Screenshot.svelte';
  import Tabs from '../components/Tabs.svelte';
  import { MAX_INTERVIEW_PREP, PORTAL_SITES } from '@jobhunters/core';
  import { tr, ui } from '../lib/i18n.svelte';
  import { paths } from '../lib/route';
  import dashboardShot from '../assets/help/dashboard.jpg';
  import jobsShot from '../assets/help/jobs.jpg';
  import job_detailShot from '../assets/help/job-detail.jpg';
  import add_jobShot from '../assets/help/add-job.jpg';
  import applicationsShot from '../assets/help/applications.jpg';
  import application_detailShot from '../assets/help/application-detail.jpg';
  import kanbanShot from '../assets/help/kanban.jpg';
  import tasksShot from '../assets/help/tasks.jpg';
  import settingsShot from '../assets/help/settings.jpg';

  let tab = $state('how');
</script>

<div class="stack-lg" data-ui="help">
  <div class="page-title"><h1>{tr('ui.help.title')}</h1></div>
  <Tabs
    items={[
      { id: 'how', label: tr('ui.help.how.title') },
      { id: 'dashboard', label: tr('ui.help.dashboard.title') },
      { id: 'jobs', label: tr('ui.help.jobs.title') },
      { id: 'applications', label: tr('ui.help.applications.title') },
      { id: 'companies', label: tr('ui.help.companies.title') },
      { id: 'search', label: tr('ui.help.search.title') },
      { id: 'calendar', label: tr('ui.help.calendar.title') },
      { id: 'emails', label: tr('ui.help.emails.title') },
      { id: 'tasks', label: tr('ui.help.tasks.title') },
      { id: 'settings', label: tr('ui.help.settings.title') },
      { id: 'tips', label: tr('ui.help.tips.title') },
    ]}
    bind:active={tab}
    label={tr('ui.help.tabs')}
  />
  <div class="stack-lg" role="tabpanel" data-ui="help.panel" id="panel-{tab}" aria-labelledby="tab-{tab}">
  {#if tab === 'how'}
  <Card ui="help.how">
    <h2>{tr('ui.help.how.title')}</h2>
    <p>{tr('ui.help.how.intro')}</p>
    <ol>
      <li>{tr('ui.help.how.i1')}</li>
      <li>{tr('ui.help.how.i2')}</li>
      <li>{tr('ui.help.how.i3')}</li>
      <li>{tr('ui.help.how.i4')}</li>
      <li>{tr('ui.help.how.i5')}</li>
      <li>{tr('ui.help.how.i6')}</li>
      <li>{tr('ui.help.how.i7')}</li>
    </ol>
  </Card>
  {:else if tab === 'dashboard'}
  <Card ui="help.dashboard">
    <h2>{tr('ui.help.dashboard.title')}</h2>
    <p>{tr('ui.help.dashboard.intro')}</p>
    <Screenshot ui="help.shot.dashboard" src={dashboardShot} caption={tr('ui.help.shot.dashboard')} />
    <ul>
      <li>{tr('ui.help.dashboard.i1')}</li>
      <li>{tr('ui.help.dashboard.i2')}</li>
      <li>{tr('ui.help.dashboard.i3')}</li>
      <li>{tr('ui.help.dashboard.i4')}</li>
      <li>{tr('ui.help.dashboard.i5')}</li>
    </ul>
    <p><a data-ui="help.open.dashboard" href={paths.dashboard}>{tr('ui.help.open', { name: tr('ui.help.dashboard.title') })}</a></p>
  </Card>
  {:else if tab === 'jobs'}
  <Card ui="help.jobs">
    <h2>{tr('ui.help.jobs.title')}</h2>
    <p>{tr('ui.help.jobs.intro')}</p>
    <Screenshot ui="help.shot.jobs" src={jobsShot} caption={tr('ui.help.shot.jobs')} />
    <ul>
      <li>{tr('ui.help.jobs.i1')}</li>
      <li>{tr('ui.help.jobs.i2')}</li>
      <li>{tr('ui.help.jobs.i3')}</li>
      <li>{tr('ui.help.jobs.i4')}</li>
      <li>{tr('ui.help.jobs.i5')}</li>
      <li>{tr('ui.help.jobs.i6')}</li>
      <li>{tr('ui.help.jobs.i7')}</li>
      <li>{tr('ui.help.jobs.i8')}</li>
      <li>{tr('ui.help.jobs.i9')}</li>
      <li>{tr('ui.help.jobs.i10')}</li>
      <li>{tr('ui.help.jobs.i11')}</li>
      <li>{tr('ui.help.jobs.i12')}</li>
      <li>{tr('ui.help.jobs.i13')}</li>
      <li>{tr('ui.help.jobs.i14')}</li>
      <li>{tr('ui.help.jobs.i15')}</li>
      <li>{tr('ui.help.jobs.i16')}</li>
      <li>{tr('ui.help.jobs.i17')}</li>
      <li>{tr('ui.help.jobs.i18')}</li>
      <li>{tr('ui.help.jobs.i19')}</li>
      <li>{tr('ui.help.jobs.i20')}</li>
      <li>{tr('ui.help.jobs.i21')}</li>
      <li>{tr('ui.help.jobs.i22')}</li>
      <li>{tr('ui.help.jobs.i27')}</li>
      <li>{tr('ui.help.jobs.i23')}</li>
      <li>{tr('ui.help.jobs.i24')}</li>
      <li>{tr('ui.help.jobs.i25')}</li>
      <li>{tr('ui.help.jobs.i26')}</li>
      <li>{tr('ui.help.jobs.i28')}</li>
      <li>{tr('ui.help.jobs.i29')}</li>
      <li>{tr('ui.help.jobs.i30')}</li>
      <li>{tr('ui.help.jobs.i31')}</li>
      <li>{tr('ui.help.jobs.i32')}</li>
      <li>{tr('ui.help.jobs.i33')}</li>
    </ul>
    <h3>{tr('ui.help.jobs.sites.title')}</h3>
    <p>{tr('ui.help.jobs.sites.intro')}</p>
    <ul data-ui="help.sites">
      {#each PORTAL_SITES as site (site.id)}
        <li><a data-ui="help.site.{site.id}" href={site.url} target="_blank" rel="noopener noreferrer">{site.name}</a></li>
      {/each}
    </ul>
    <div class="pair">
    <Screenshot ui="help.shot.job-detail" src={job_detailShot} caption={tr('ui.help.shot.job-detail')} />
    <Screenshot ui="help.shot.add-job" src={add_jobShot} caption={tr('ui.help.shot.add-job')} />
    </div>
    <p><a data-ui="help.open.jobs" href={paths.jobs}>{tr('ui.help.open', { name: tr('ui.help.jobs.title') })}</a></p>
  </Card>
  {:else if tab === 'applications'}
  <Card ui="help.applications">
    <h2>{tr('ui.help.applications.title')}</h2>
    <p>{tr('ui.help.applications.intro')}</p>
    <div class="pair">
    <Screenshot ui="help.shot.application-detail" src={application_detailShot} caption={tr('ui.help.shot.application-detail')} />
    <Screenshot ui="help.shot.kanban" src={kanbanShot} caption={tr('ui.help.shot.kanban')} />
    </div>
    <ul>
      <li>{tr('ui.help.applications.i1')}</li>
      <li>{tr('ui.help.applications.i2')}</li>
      <li>{tr('ui.help.applications.i3')}</li>
      <li>{tr('ui.help.applications.i4')}</li>
      <li>{tr('ui.help.applications.i5')}</li>
      <li>{tr('ui.help.applications.i6')}</li>
      <li>{tr('ui.help.applications.i7')}</li>
      <li>{tr('ui.help.applications.i8')}</li>
      <li>{tr('ui.help.applications.i9')}</li>
      <li>{tr('ui.help.applications.i10')}</li>
      <li>{tr('ui.help.applications.i11')}</li>
      <li>{tr('ui.help.applications.i12')}</li>
      <li>{tr('ui.help.applications.i13')}</li>
      <li>{tr('ui.help.applications.interview', { max: MAX_INTERVIEW_PREP.toLocaleString(ui.locale) })}</li>
    </ul>
    <Screenshot ui="help.shot.applications" src={applicationsShot} caption={tr('ui.help.shot.applications')} />
    <p><a data-ui="help.open.applications" href={paths.applications}>{tr('ui.help.open', { name: tr('ui.help.applications.title') })}</a></p>
  </Card>
  {:else if tab === 'companies'}
  <Card ui="help.companies">
    <h2>{tr('ui.help.companies.title')}</h2>
    <p>{tr('ui.help.companies.intro')}</p>
    <ul>
      <li>{tr('ui.help.companies.i1')}</li>
    </ul>
    <p><a data-ui="help.open.companies" href={paths.companies}>{tr('ui.help.open', { name: tr('ui.help.companies.title') })}</a></p>
  </Card>
  {:else if tab === 'calendar'}
  <Card ui="help.calendar">
    <h2>{tr('ui.help.calendar.title')}</h2>
    <p>{tr('ui.help.calendar.intro')}</p>
    <ul>
      <li>{tr('ui.help.calendar.i1')}</li>
      <li>{tr('ui.help.calendar.i2')}</li>
      <li>{tr('ui.help.calendar.i3')}</li>
      <li>{tr('ui.help.calendar.i4')}</li>
      <li>{tr('ui.help.calendar.i6')}</li>
      <li>{tr('ui.help.calendar.i5')}</li>
    </ul>
    <p><a data-ui="help.open.calendar" href={paths.calendar}>{tr('ui.help.open', { name: tr('ui.help.calendar.title') })}</a></p>
  </Card>
  {:else if tab === 'emails'}
  <Card ui="help.emails">
    <h2>{tr('ui.help.emails.title')}</h2>
    <p>{tr('ui.help.emails.intro')}</p>
    <ul>
      <li>{tr('ui.help.emails.i1')}</li>
      <li>{tr('ui.help.emails.i2')}</li>
      <li>{tr('ui.help.emails.i3')}</li>
      <li>{tr('ui.help.emails.i4')}</li>
      <li>{tr('ui.help.emails.i5')}</li>
      <li>{tr('ui.help.emails.i6')}</li>
      <li>{tr('ui.help.emails.i7')}</li>
      <li>{tr('ui.help.emails.i8')}</li>
      <li>{tr('ui.help.emails.i9')}</li>
    </ul>
    <p><a data-ui="help.open.emails" href={paths.emails}>{tr('ui.help.open', { name: tr('ui.help.emails.title') })}</a></p>
  </Card>
  {:else if tab === 'search'}
  <Card ui="help.search">
    <h2>{tr('ui.help.search.title')}</h2>
    <ul>
      <li>{tr('ui.help.search.i1')}</li>
      <li>{tr('ui.help.search.i2')}</li>
      <li>{tr('ui.help.search.i3')}</li>
    </ul>
  </Card>
  {:else if tab === 'tasks'}
  <Card ui="help.tasks">
    <h2>{tr('ui.help.tasks.title')}</h2>
    <p>{tr('ui.help.tasks.intro')}</p>
    <Screenshot ui="help.shot.tasks" src={tasksShot} caption={tr('ui.help.shot.tasks')} />
    <ul>
      <li>{tr('ui.help.tasks.i1')}</li>
      <li>{tr('ui.help.tasks.i2')}</li>
      <li>{tr('ui.help.tasks.i3')}</li>
      <li>{tr('ui.help.tasks.i4')}</li>
    </ul>
    <p><a data-ui="help.open.tasks" href={paths.tasks}>{tr('ui.help.open', { name: tr('ui.help.tasks.title') })}</a></p>
  </Card>
  {:else if tab === 'settings'}
  <Card ui="help.settings">
    <h2>{tr('ui.help.settings.title')}</h2>
    <p>{tr('ui.help.settings.intro')}</p>
    <Screenshot ui="help.shot.settings" src={settingsShot} caption={tr('ui.help.shot.settings')} />
    <ul>
      <li>{tr('ui.help.settings.i1')}</li>
      <li>{tr('ui.help.settings.i2')}</li>
      <li>{tr('ui.help.settings.i3')}</li>
      <li>{tr('ui.help.settings.i4')}</li>
      <li>{tr('ui.help.settings.i5')}</li>
      <li>{tr('ui.help.settings.i6')}</li>
      <li>{tr('ui.help.settings.i7')}</li>
      <li>{tr('ui.help.settings.i8')}</li>
      <li>{tr('ui.help.settings.i9')}</li>
      <li>{tr('ui.help.settings.i10')}</li>
      <li>{tr('ui.help.settings.i11')}</li>
      <li>{tr('ui.help.settings.i12')}</li>
      <li>{tr('ui.help.settings.i13')}</li>
      <li>{tr('ui.help.settings.i14')}</li>
    </ul>
    <p><a data-ui="help.open.settings" href={paths.settings}>{tr('ui.help.open', { name: tr('ui.help.settings.title') })}</a></p>
  </Card>
  {:else if tab === 'tips'}
  <Card ui="help.tips">
    <h2>{tr('ui.help.tips.title')}</h2>
    <ul>
      <li>{tr('ui.help.tips.i1')}</li>
      <li>{tr('ui.help.tips.i2')}</li>
      <li>{tr('ui.help.tips.i3')}</li>
      <li>{tr('ui.help.tips.i4')}</li>
      <li>{tr('ui.help.tips.i5')}</li>
      <li>{tr('ui.help.tips.refresh')}</li>
    </ul>
  </Card>
  {/if}
  </div>
</div>

<style>
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-3); }
  @media (max-width: 640px) { .pair { grid-template-columns: 1fr; } }
  ul, ol { margin: 0; padding-inline-start: var(--space-5); display: flex; flex-direction: column; gap: var(--space-1); }
</style>
