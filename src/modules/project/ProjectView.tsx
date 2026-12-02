// 📄 Project page. Reads like a status report; editing happens in place for
// the things people do often (resolve an issue, record a decision, move the
// phase) and in the "Update project" drawer for everything else. Every edit
// in place goes through updateProjectField with the value the field started
// from, which is what lets the tracker detect a concurrent edit. The drawer
// is different: it holds a draft and saves it all at once with updateProject
// when the person clicks Save, or drops it on Cancel. Project owners update
// here: on a project linked to monday.com, a save is written to monday.com
// first (useTracker decides), so nothing on this page is locked.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EditableDate, EditableText, EditableTextArea, ProgressControl, ageLabel, Drawer, EmptyState, formatLogValue, RAG_KEYS, Tag, usePlatform, Icon, formatDay, FIELD_LABELS, PHASE, PHASE_SEQUENCE, RAG, SEVERITY, TREND, VALIDATION, dateOnly, daysSince, pillarLabel, slipDays, isStale, needsDecision, pushesToMonday, safeWebUrl, draftWith, type Phase, type Project, type ProjectDraft, type ProjectDraftKey, type ProjectFieldKey, type ProjectFieldValue, type RagStatus, type Severity, type Trend, type Validation } from '@sdk'

const PHASES = Object.keys(PHASE) as Exclude<Phase, ''>[]
const VALIDATIONS = Object.keys(VALIDATION) as Exclude<Validation, ''>[]

export function ProjectView(props: { id: string }) {
  const { tracker, navigate, canWrite, contextOf, openChangeLog, mondayLink } = usePlatform()
  const project = tracker.state.projects.find((candidate) => candidate.id === props.id)
  const [editing, setEditing] = useState(false)

  if (!project) {
    return (
      <div className="page">
        <button type="button" className="back-link" onClick={() => navigate({ module: 'portfolio' })}>
          <Icon.ArrowLeft size={15} /> Portfolio
        </button>
        <EmptyState title="This project no longer exists">It may have been deleted. The change log keeps a record of what happened.</EmptyState>
      </div>
    )
  }

  const context = contextOf(project)
  const stale = isStale(project, tracker.settings.staleThresholdDays)
  const age = daysSince(project.updatedAt)
  const boardUrl = safeWebUrl(project.mondayBoardUrl)

  return (
    <div className="page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <button type="button" className="crumb-root" onClick={() => navigate({ module: 'portfolio' })}>
          <Icon.ArrowLeft size={14} /> Portfolio
        </button>
        {context.pillar && (
          <>
            <span className="crumb-sep">/</span>
            <button type="button" onClick={() => navigate({ module: 'portfolio', params: { pillar: context.pillar!.id } })}>
              {pillarLabel(context.pillar, context.pillarIndex).title}
            </button>
          </>
        )}
        {context.initiative && (
          <>
            <span className="crumb-sep">/</span>
            <button
              type="button"
              onClick={() =>
                navigate({ module: 'portfolio', params: { pillar: context.pillar?.id, initiative: context.initiative!.id } })
              }
            >
              {context.initiative.title}
            </button>
          </>
        )}
      </nav>

      <div className="page-head project-head">
        <div className="page-head-text">
          <h1 className="page-title">{project.title}</h1>
          <div className="tag-row">
            <Tag tone={project.rag}>{RAG[project.rag].label}</Tag>
            <Tag tone="outline">
              {TREND[project.trending].symbol} {TREND[project.trending].label}
            </Tag>
            <Tag tone="outline">{project.phase ? PHASE[project.phase]?.label : 'No phase'}</Tag>
            {project.validation && (
              <Tag tone={VALIDATION[project.validation].tone} title={FIELD_LABELS.validation}>
                Validation · {VALIDATION[project.validation].label}
              </Tag>
            )}
            {stale && age !== null && <Tag tone="amber">Stale · {age} days</Tag>}
            {needsDecision(project) && <Tag tone="blue">Decision waiting</Tag>}
            {project.planLink && (
              <a className="tag tag-accent" href={project.planLink} target="_blank" rel="noopener noreferrer">
                Project plan <Icon.External size={12} />
              </a>
            )}
            {boardUrl && (
              <a className="tag tag-accent" href={boardUrl} target="_blank" rel="noopener noreferrer" title="The project's board on monday.com">
                monday.com board <Icon.External size={12} />
              </a>
            )}
          </div>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-ghost" onClick={() => openChangeLog(project.id)}>
            <Icon.History size={16} /> Change log
          </button>
          {mondayLink(project) && (
            <a className="btn btn-ghost" href={mondayLink(project)} target="_blank" rel="noopener noreferrer">
              Open in monday <Icon.External size={14} />
            </a>
          )}
          {canWrite && (
            <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>
              Update project
            </button>
          )}
        </div>
      </div>

      <PhaseStepper project={project} />

      <div className="project-grid">
        <div className="stack">
          <section className="card pad">
            <div className="label-caps">Scope</div>
            <p className="prose">{project.scope.trim() || <span className="muted">No scope written yet.</span>}</p>
            <div className="split three">
              <div>
                <div className="label-caps">Next milestone</div>
                <p className="prose">
                  {project.nextMilestone.trim() || (
                    <span className="muted">{project.nextMilestoneDate ? 'Unnamed milestone' : 'No milestone set.'}</span>
                  )}
                  {project.nextMilestoneDate && <span className="muted"> · {formatDay(project.nextMilestoneDate)}</span>}
                </p>
              </div>
              <div>
                <div className="label-caps">{FIELD_LABELS.dependencies}</div>
                <p className="prose">{project.dependencies.trim() || <span className="muted">None recorded.</span>}</p>
              </div>
              <div>
                <div className="label-caps tone-red">Key risk / blocker</div>
                <p className="prose">{project.keyRisk.trim() || <span className="muted">None recorded.</span>}</p>
              </div>
            </div>
          </section>

          <DecisionCard project={project} />
          <IssuesCard project={project} />
        </div>

        <div className="stack">
          <section className="card pad">
            <h2 className="card-title">Owners</h2>
            <dl className="owner-list">
              <dt>Business owner</dt>
              <dd>{project.businessOwner || <span className="muted">Not set</span>}</dd>
              <dt>Delivery owner</dt>
              <dd>{project.executionOwner || <span className="muted">Not set</span>}</dd>
              <dt>Project manager</dt>
              <dd>{project.projectManager || <span className="muted">Not set</span>}</dd>
            </dl>
          </section>

          <ScheduleCard project={project} />
          <RecentChanges project={project} />
        </div>
      </div>

      {editing && <UpdateDrawer project={project} onClose={() => setEditing(false)} />}
    </div>
  )
}

function useFieldUpdater(project: Project) {
  const { tracker, canWrite } = usePlatform()
  return (field: ProjectFieldKey, value: ProjectFieldValue) => {
    if (!canWrite) return
    void tracker.actions.updateProjectField(project.id, field, value, project[field] as ProjectFieldValue)
  }
}

function PhaseStepper({ project }: { project: Project }) {
  const { canWrite } = usePlatform()
  const update = useFieldUpdater(project)
  const multi = project.phase === 'multi_phase'
  const current = PHASE_SEQUENCE.findIndex((phase) => phase === project.phase)
  const multiLabel = PHASE.multi_phase.label

  return (
    <section className={`card stepper${multi ? ' release' : ''}`} aria-label="Phase">
      <ol className="steps">
        {PHASE_SEQUENCE.map((phase, index) => {
          const state = multi ? 'parallel' : index < current ? 'done' : index === current ? 'current' : 'todo'
          const label = PHASE[phase].label
          return (
            <li key={phase} className={`step ${state}`}>
              {canWrite ? (
                <button
                  type="button"
                  title={index === current ? `Current phase: ${label}` : `Move to ${label}`}
                  aria-current={index === current ? 'step' : undefined}
                  onClick={() => update('phase', index === current ? '' : phase)}
                >
                  <span className="step-bar" />
                  <span className="step-label">{label}</span>
                </button>
              ) : (
                <span aria-current={index === current ? 'step' : undefined}>
                  <span className="step-bar" />
                  <span className="step-label">{label}</span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
      {canWrite ? (
        <button
          type="button"
          className={`release-toggle${multi ? ' active' : ''}`}
          aria-pressed={multi}
          title={multi ? 'Clear multi-phase' : 'Phases run in parallel across releases'}
          onClick={() => update('phase', multi ? '' : 'multi_phase')}
        >
          {multiLabel}
        </button>
      ) : (
        multi && <span className="release-toggle active">{multiLabel}</span>
      )}
      <div className="stepper-progress">
        <span className="stepper-value">{project.progress}%</span>
        <span className="muted small">progress</span>
      </div>
    </section>
  )
}

function DecisionCard({ project }: { project: Project }) {
  const { canWrite, tracker } = usePlatform()
  const { actions } = tracker
  const [mode, setMode] = useState<'idle' | 'record' | 'raise'>('idle')
  const [draft, setDraft] = useState('')
  const asked = project.decisionNeeded.trim()
  const decided = project.decisionOutcome.trim()

  const status = !asked && !decided ? <Tag tone="neutral">None</Tag> : decided ? <Tag tone="green">Decided</Tag> : <Tag tone="blue">Waiting</Tag>

  const save = () => {
    if (!draft.trim()) return
    const text = draft.trim()
    void (async () => {
      if (mode === 'record') {
        await actions.updateProjectField(project.id, 'decisionOutcome', text, project.decisionOutcome)
        return
      }
      // A new ask reopens the decision. Sequential writes: each one reads the
      // fresh state, so the second must not start before the first lands.
      await actions.updateProjectField(project.id, 'decisionNeeded', text, project.decisionNeeded)
      if (project.decisionOutcome) await actions.updateProjectField(project.id, 'decisionOutcome', '', project.decisionOutcome)
    })()
    setDraft('')
    setMode('idle')
  }

  return (
    <section className="card pad">
      <div className="card-title-row flush">
        <h2 className="card-title">Decision</h2>
        {status}
      </div>
      {asked ? (
        <p className="prose">
          <span className="label-inline">Asked</span> {project.decisionNeeded}
        </p>
      ) : (
        !decided && <p className="prose muted">No decision requested.</p>
      )}
      {decided && (
        <p className="prose">
          <span className="label-inline green">Decided</span> {project.decisionOutcome}
        </p>
      )}

      {canWrite && mode !== 'idle' && (
        <div className="inline-form">
          <textarea
            className="input"
            rows={3}
            autoFocus
            value={draft}
            placeholder={mode === 'record' ? 'What leadership decided, and by whom' : 'The specific ask of leadership'}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="row-actions">
            <button type="button" className="btn btn-primary sm" disabled={!draft.trim()} onClick={save}>
              {mode === 'record' ? 'Record decision' : 'Request decision'}
            </button>
            <button type="button" className="btn btn-quiet sm" onClick={() => setMode('idle')}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {canWrite && mode === 'idle' && (
        <div className="row-actions">
          {asked && !decided && (
            <button type="button" className="btn btn-primary sm" onClick={() => setMode('record')}>
              Record the decision
            </button>
          )}
          {(!asked || decided) && (
            <button type="button" className="btn btn-ghost sm" onClick={() => setMode('raise')}>
              {asked ? 'Request a new decision' : 'Request a decision'}
            </button>
          )}
          {decided && asked && (
            <span className="muted small">Requesting a new decision keeps this one in the change log.</span>
          )}
        </div>
      )}
    </section>
  )
}

function IssuesCard({ project }: { project: Project }) {
  const { tracker, canWrite, ask } = usePlatform()
  const { actions } = tracker
  const [draft, setDraft] = useState('')
  const [showResolved, setShowResolved] = useState(false)
  const open = project.issues.filter((issue) => issue.status === 'open')
  const resolved = project.issues.filter((issue) => issue.status === 'resolved')
  const visible = showResolved ? [...open, ...resolved] : open

  const add = () => {
    if (!draft.trim()) return
    void actions.addIssue(project.id, draft.trim())
    setDraft('')
  }

  return (
    <section className="card">
      <div className="card-title-row">
        <h2 className="card-title">Issues</h2>
        <span className="muted small">
          {open.length} open{resolved.length ? ` · ${resolved.length} resolved` : ''}
        </span>
      </div>
      {visible.length === 0 && <div className="list-empty">No open issues.</div>}
      <ul className="issue-list">
        {visible.map((issue) => (
          <li key={issue.id} className={`issue-row${issue.status === 'resolved' ? ' resolved' : ''}`}>
            {canWrite ? (
              <select
                className={`sev-select sev-${issue.severity}`}
                value={issue.severity}
                aria-label="Severity"
                onChange={(event) => void actions.setIssueSeverity(project.id, issue.id, event.target.value as Severity)}
              >
                {(Object.keys(SEVERITY) as Severity[]).map((key) => (
                  <option key={key} value={key}>
                    {SEVERITY[key].label}
                  </option>
                ))}
              </select>
            ) : (
              <span className={`sev-select sev-${issue.severity}`}>{SEVERITY[issue.severity].label}</span>
            )}
            <span className="issue-text">{issue.title}</span>
            {canWrite && (
              <span className="row-actions">
                <button
                  type="button"
                  className="btn btn-ghost sm"
                  onClick={() => void actions.toggleIssue(project.id, issue.id, issue.status === 'open' ? 'resolved' : 'open')}
                >
                  {issue.status === 'open' ? (
                    <>
                      <Icon.Check size={14} /> Resolve
                    </>
                  ) : (
                    'Reopen'
                  )}
                </button>
                <button
                  type="button"
                  className="icon-btn sm danger"
                  aria-label="Remove issue"
                  title="Remove issue"
                  onClick={() =>
                    ask({
                      title: 'Remove issue?',
                      message: `Remove “${issue.title}”? Resolving keeps it on record; removing deletes it.`,
                      confirmLabel: 'Remove',
                      onConfirm: () => void actions.deleteIssue(project.id, issue.id),
                    })
                  }
                >
                  <Icon.Trash size={15} />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {resolved.length > 0 && (
        <div className="card-foot">
          <button type="button" className="link-btn" onClick={() => setShowResolved((v) => !v)}>
            {showResolved ? 'Hide resolved' : `Show ${resolved.length} resolved`}
          </button>
        </div>
      )}
      {canWrite && (
        <div className="card-foot add-issue">
          <input
            className="input"
            value={draft}
            placeholder="Log a new issue…"
            aria-label="New issue"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && add()}
          />
          <button type="button" className="btn btn-ghost" disabled={!draft.trim()} onClick={add}>
            Add issue
          </button>
        </div>
      )}
    </section>
  )
}

function ScheduleCard({ project }: { project: Project }) {
  const slip = slipDays(project)
  const row = (label: string, value: string) => (
    <>
      <dt>{label}</dt>
      <dd>{value.trim() ? formatDay(value.trim()) : <span className="muted">Not set</span>}</dd>
    </>
  )
  return (
    <section className="card pad">
      <div className="card-title-row flush">
        <h2 className="card-title">Schedule</h2>
        {slip !== null && slip > 0 && <Tag tone="amber">+{slip}d slip</Tag>}
        {slip !== null && slip < 0 && <Tag tone="green">{Math.abs(slip)}d early</Tag>}
      </div>
      <dl className="schedule">
        {row('Start', project.startDate)}
        {row('Original end', project.originalEndDate)}
        {row('Forecast end', project.forecastEndDate)}
      </dl>
    </section>
  )
}

function RecentChanges({ project }: { project: Project }) {
  const { tracker, openChangeLog } = usePlatform()
  const entries = useMemo(() => tracker.log.filter((entry) => entry.projectId === project.id), [tracker.log, project.id])
  return (
    <section className="card pad">
      <div className="card-title-row flush">
        <h2 className="card-title">Recent changes</h2>
        {entries.length > 0 && (
          <button type="button" className="link-btn" onClick={() => openChangeLog(project.id)}>
            View all
          </button>
        )}
      </div>
      <p className="muted small">
        Last updated {project.updatedAt ? formatDay(dateOnly(project.updatedAt)) : '—'}
        {project.updatedByName ? ` by ${project.updatedByName}` : ''}.
      </p>
      {entries.length > 0 && (
        <ul className="mini-log">
          {entries.slice(0, 5).map((entry) => (
            <li key={entry.id}>
              <span className="mini-log-field">{entry.field}</span>
              <span className="mini-log-value">{formatLogValue(entry.fieldKey, entry.newValue) || <span className="muted">(cleared)</span>}</span>
              <span className="muted small">
                {entry.editedByName || 'Unknown'} · {ageLabel(entry.timestamp)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * The update panel. Edits are held here as a draft and nothing is stored until Save, which sends
 * every changed field in one go (to monday.com first on a linked project). Cancel, the close
 * button, Escape and a click outside all discard the draft, after asking when there is one.
 */
function UpdateDrawer({ project, onClose }: { project: Project; onClose: () => void }) {
  const { tracker, mondayLive, ask } = usePlatform()
  const linked = pushesToMonday(project, 'rag', mondayLive)
  const [draft, setDraft] = useState<ProjectDraft>({})
  const [busy, setBusy] = useState(false)
  const [conflicts, setConflicts] = useState<ProjectDraftKey[]>([])

  // Event handlers read these, so a blur followed at once by a click sees the edit the blur made.
  const draftRef = useRef<ProjectDraft>({})
  const baselineRef = useRef<ProjectDraft>({})
  const projectRef = useRef(project)
  projectRef.current = project
  const busyRef = useRef(false)

  /** What the form shows: the stored project with the draft on top. */
  const view = { ...project, ...draft } as Project
  const changed = Object.keys(draft).length

  const setField = (field: ProjectDraftKey, value: ProjectFieldValue) => {
    const stored = projectRef.current
    // Remember what the field showed when it was first touched, to spot someone else's edit at save.
    if (!(field in baselineRef.current)) baselineRef.current = { ...baselineRef.current, [field]: stored[field] ?? '' }
    const next = draftWith(draftRef.current, stored, field, value)
    draftRef.current = next
    setDraft(next)
  }

  /** A text field commits when focus leaves it. Do that now, so Save and Cancel see what was typed. */
  const commitOpenField = () => {
    const active = document.activeElement
    if (active instanceof HTMLElement) active.blur()
  }

  const save = async () => {
    if (busyRef.current) return
    commitOpenField()
    const changes = draftRef.current
    if (Object.keys(changes).length === 0) {
      onClose()
      return
    }
    busyRef.current = true
    setBusy(true)
    const result = await tracker.actions.updateProject(project.id, changes, baselineRef.current)
    busyRef.current = false
    setBusy(false)
    if (result.status === 'saved') {
      onClose()
      return
    }
    if (result.status === 'conflict') {
      // The person has now been told. A second Save keeps their values.
      baselineRef.current = {}
      setConflicts(result.fields)
    }
  }

  const requestClose = () => {
    if (busyRef.current) return
    commitOpenField()
    const count = Object.keys(draftRef.current).length
    if (count === 0) {
      onClose()
      return
    }
    ask({
      title: 'Discard changes?',
      message: `You have ${count} unsaved change${count === 1 ? '' : 's'} to “${project.title}”. Nothing has been saved yet.`,
      confirmLabel: 'Discard changes',
      onConfirm: onClose,
    })
  }
  // One identity for the life of the panel, so the drawer does not re-run its focus handling on every edit.
  const closeRef = useRef(requestClose)
  closeRef.current = requestClose
  const close = useCallback(() => closeRef.current(), [])

  const fieldName = (field: ProjectDraftKey) => (field === 'title' ? 'Project name' : FIELD_LABELS[field])

  return (
    <Drawer
      label={`Update ${project.title}`}
      onClose={close}
      wide
      header={<span className="muted small">Nothing is saved until you click Save.</span>}
      actions={<ProjectSettingsMenu project={project} onClose={onClose} />}
      footer={
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void save()}>
            {busy ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>
            Cancel
          </button>
          <span className="muted small" aria-live="polite" style={{ marginLeft: 8 }}>
            {changed === 0 ? 'No changes yet' : `${changed} unsaved change${changed === 1 ? '' : 's'}`}
          </span>
        </div>
      }
    >
      <h2 className="drawer-title">Update project</h2>
      <p className="muted">{project.title}</p>
      {linked && (
        <p className="muted small" role="note">
          Save writes your changes to monday.com first, then here, so the two stay in step. If monday.com does not take them, nothing is saved. Issues, the decision made, the plan link and the monday.com board link are kept in WiseTrack only.
        </p>
      )}
      {conflicts.length > 0 && (
        <p className="small" role="alert">
          While this panel was open, someone else changed {conflicts.map(fieldName).join(', ')}. Nothing was saved. Click Save again to replace their {conflicts.length === 1 ? 'value' : 'values'} with yours, or Cancel to keep theirs.
        </p>
      )}

      <fieldset className="form-section">
        <legend>Project</legend>
        <label className="field">
          <span>Project name</span>
          <EditableText value={view.title} onCommit={(value) => setField('title', value)} />
        </label>
      </fieldset>

      <fieldset className="form-section">
        <legend>Status</legend>
        <div className="rag-picker" role="radiogroup" aria-label={FIELD_LABELS.rag}>
          {RAG_KEYS.map((key: RagStatus) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={view.rag === key}
              className={`rag-option rag-${key}${view.rag === key ? ' active' : ''}`}
              onClick={() => view.rag !== key && setField('rag', key)}
            >
              <span className={`dot dot-${key}`} /> {RAG[key].label}
            </button>
          ))}
        </div>
        <div className="form-grid three">
          <label className="field">
            <span>{FIELD_LABELS.trending}</span>
            <select className="select" value={view.trending} onChange={(event) => setField('trending', event.target.value as Trend)}>
              {(Object.keys(TREND) as Trend[]).map((key) => (
                <option key={key} value={key}>
                  {TREND[key].symbol} {TREND[key].label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{FIELD_LABELS.phase}</span>
            <select className="select" value={view.phase} onChange={(event) => setField('phase', event.target.value as Phase)}>
              <option value="">No phase</option>
              {PHASES.map((key) => (
                <option key={key} value={key}>
                  {PHASE[key].label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{FIELD_LABELS.validation}</span>
            <select className="select" value={view.validation} onChange={(event) => setField('validation', event.target.value as Validation)}>
              <option value="">Not set</option>
              {VALIDATIONS.map((key) => (
                <option key={key} value={key}>
                  {VALIDATION[key].label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ProgressControl value={view.progress} onCommit={(value) => setField('progress', value)} />
      </fieldset>

      <fieldset className="form-section">
        <legend>Next milestone</legend>
        <div className="form-grid wide-first">
          <label className="field">
            <span>{FIELD_LABELS.nextMilestone}</span>
            <EditableText value={view.nextMilestone} onCommit={(value) => setField('nextMilestone', value)} />
          </label>
          <label className="field">
            <span>Date</span>
            <EditableDate value={view.nextMilestoneDate} onCommit={(value) => setField('nextMilestoneDate', value)} />
          </label>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend>Dependencies, risk and decision</legend>
        <label className="field">
          <span>{FIELD_LABELS.dependencies}</span>
          <EditableTextArea
            value={view.dependencies}
            placeholder="Teams, vendors or other projects this one is waiting on"
            onCommit={(value) => setField('dependencies', value)}
          />
        </label>
        <label className="field">
          <span>{FIELD_LABELS.keyRisk}</span>
          <EditableTextArea value={view.keyRisk} placeholder="Why the status is what it is" onCommit={(value) => setField('keyRisk', value)} />
        </label>
        <label className="field">
          <span>Decision needed from leadership</span>
          <EditableTextArea value={view.decisionNeeded} placeholder="The specific ask, if any" onCommit={(value) => setField('decisionNeeded', value)} />
        </label>
        <label className="field">
          <span>{FIELD_LABELS.decisionOutcome}</span>
          <EditableTextArea
            value={view.decisionOutcome}
            placeholder="Fill in once leadership has decided"
            onCommit={(value) => setField('decisionOutcome', value)}
          />
        </label>
      </fieldset>

      <fieldset className="form-section">
        <legend>Owners</legend>
        <div className="form-grid three">
          <label className="field">
            <span>{FIELD_LABELS.businessOwner}</span>
            <EditableText value={view.businessOwner} onCommit={(value) => setField('businessOwner', value)} />
          </label>
          <label className="field">
            <span>{FIELD_LABELS.executionOwner}</span>
            <EditableText value={view.executionOwner} onCommit={(value) => setField('executionOwner', value)} />
          </label>
          <label className="field">
            <span>{FIELD_LABELS.projectManager}</span>
            <EditableText value={view.projectManager} onCommit={(value) => setField('projectManager', value)} />
          </label>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend>Schedule</legend>
        <div className="form-grid three">
          <label className="field">
            <span>{FIELD_LABELS.startDate}</span>
            <EditableDate value={view.startDate} onCommit={(value) => setField('startDate', value)} />
          </label>
          <label className="field">
            <span>{FIELD_LABELS.originalEndDate}</span>
            <EditableDate value={view.originalEndDate} onCommit={(value) => setField('originalEndDate', value)} />
          </label>
          <label className="field">
            <span>{FIELD_LABELS.forecastEndDate}</span>
            <EditableDate value={view.forecastEndDate} onCommit={(value) => setField('forecastEndDate', value)} />
          </label>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend>Scope and plan</legend>
        <label className="field">
          <span>
            {FIELD_LABELS.scope} ({view.scope.length}/250)
          </span>
          <EditableTextArea
            value={view.scope}
            maxLength={250}
            rows={3}
            placeholder="One to two sentences describing what this project covers"
            onCommit={(value) => setField('scope', value)}
          />
        </label>
        <label className="field">
          <span>Detailed project plan link</span>
          <EditableText value={view.planLink} placeholder="https://…" onCommit={(value) => setField('planLink', value)} />
        </label>
        <label className="field">
          <span>{FIELD_LABELS.mondayBoardUrl}</span>
          <EditableText value={view.mondayBoardUrl ?? ''} placeholder="https://…monday.com/boards/…" onCommit={(value) => setField('mondayBoardUrl', value.trim())} />
          <span className="muted small">Paste the address of this project’s board on monday.com. It shows as a “monday.com board” link on the project page.</span>
        </label>
      </fieldset>
    </Drawer>
  )
}

/** Gear menu in the drawer's corner. Rare, destructive actions live here so they take a deliberate extra click. */
function ProjectSettingsMenu({ project, onClose }: { project: Project; onClose: () => void }) {
  const { ask, tracker, navigate, contextOf, mondayLive } = usePlatform()
  const managed = mondayLive && Boolean(project.mondayId)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [open])

  const confirmDelete = () => {
    setOpen(false)
    ask({
      title: 'Delete project?',
      message: `Delete “${project.title}”? It disappears from the portfolio and every report. The change log records the deletion but cannot undo it.`,
      confirmLabel: 'Delete project',
      onConfirm: () => {
        const context = contextOf(project)
        void tracker.actions.deleteProject(project.id)
        onClose()
        navigate({ module: 'portfolio', params: { pillar: context.pillar?.id, initiative: context.initiative?.id } }, { replace: true })
      },
    })
  }

  return (
    <div className="drawer-menu" ref={wrapRef}>
      <button
        type="button"
        className={`icon-btn${open ? ' active' : ''}`}
        aria-label="Project settings"
        title="Project settings"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon.Settings />
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-label">Project settings</div>
          {managed ? (
            <div className="menu-label">Linked to monday.com. To delete it, remove it in monday.com.</div>
          ) : (
            <button type="button" role="menuitem" className="menu-item danger" onClick={confirmDelete}>
              <Icon.Trash size={16} /> Delete project…
            </button>
          )}
        </div>
      )}
    </div>
  )
}
