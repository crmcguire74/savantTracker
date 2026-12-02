// 🪝 The one stateful hook. It owns the tracker's data, every mutation, and
// the conflict/import/export flows. Components stay presentational.
//
// Every write follows the same three steps: read the freshest state through
// the repository, build the next immutable state, persist it. Nothing mutates
// in place, which is what makes the change log trustworthy and the undo path
// ("restore previous value") possible.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { defaultPolicy, normalizePolicy, type AccessPolicy } from '../auth/access'
import { runtimeInfo } from '../auth/runtime'
import { FIELD_LABELS } from '../constants'
import { TrackerRepository, bundledSnapshot, type SyncInfo } from '../data/repository'
import { decideDatasetOffer, readMarker, writeMarker, type DatasetOffer } from '../data/dataset'
import { createMondaySync, type MondaySyncApi } from '../data/mondaySync'
import { createStructureApi, type ProjectInput, type StructureApi } from '../data/structureApi'
import { planProjectUpdate, type ProjectDraft, type ProjectDraftKey, type ProjectUpdateResult } from '../data/projectUpdate'
import { pushesToMonday, safeWebUrl, structureLocked, structureMessage } from '../data/ownership'
import type { AppFile } from '../data/appfile'
import { downloadAppFile, loadAppFile } from '../lib/file-io'
import { orderState, type PillarOrder } from '../lib/pillarOrder'
import { nowISO, uid } from '../lib/id'
import { apiBaseUrl, apiHeaders, openStorage, storage, type StorageStatus } from '../storage'
import type {
  Identity,
  Initiative,
  LogEntry,
  Pillar,
  Project,
  ProjectFieldKey,
  ProjectFieldValue,
  Settings,
  TrackerState,
} from '../types'

const EMPTY_STATE: TrackerState = { quarter: '', pillars: [], initiatives: [], projects: [] }

/** Browser-only storage: note which dataset the stored data now came from. */
const rememberDataset = (file: Pick<AppFile, 'source' | 'exportedAt'>) => {
  if (storage.status.driver === 'indexeddb') writeMarker({ source: file.source, exportedAt: file.exportedAt })
}

export interface Conflict {
  projectId: string
  field: ProjectFieldKey
  mine: ProjectFieldValue
  theirs: ProjectFieldValue
}

export interface Notice {
  tone: 'info' | 'success' | 'error'
  message: string
}

export interface NewProjectInput {
  title: string
  businessOwner: string
  executionOwner: string
  /** Address of the project's own board on monday.com. Optional; kept in the tracker only. */
  mondayBoardUrl?: string
}

/** Fields an editor may change on an initiative. Name and pillar also change monday when linked. */
export type InitiativePatch = Partial<Pick<Initiative, 'title' | 'pillarId' | 'scope' | 'businessOwner' | 'executionOwner' | 'startQuarter' | 'endQuarter'>>

/** Fields an editor may change on a pillar. The name also changes monday when linked. */
export type PillarPatch = Partial<Pick<Pillar, 'title' | 'owner'>>

export interface NewInitiativeInput {
  title: string
  /** Scope statement. Optional; kept in the tracker only. */
  scope?: string
  businessOwner: string
  executionOwner: string
  startQuarter: string
  endQuarter: string
}

export function useTracker(identity: Identity, canWrite = true, canAdmin = false) {
  const repository = useMemo(() => new TrackerRepository(storage), [])

  // `raw` is what is stored. `state` is what the app shows: the same data with pillars in order.
  const [raw, setState] = useState<TrackerState>(EMPTY_STATE)
  const [pillarOrder, setPillarOrder] = useState<PillarOrder | null>(null)
  const state = useMemo(() => orderState(raw, pillarOrder), [raw, pillarOrder])
  const [log, setLog] = useState<LogEntry[]>([])
  const [settings, setSettings] = useState<Settings>({ staleThresholdDays: 30 })
  const [access, setAccess] = useState<AccessPolicy>(defaultPolicy)
  const [syncInfo, setSyncInfo] = useState<SyncInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [conflict, setConflict] = useState<Conflict | null>(null)
  const [datasetOffer, setDatasetOffer] = useState<DatasetOffer | null>(null)
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(storage.status)

  const stateRef = useRef(raw)
  useEffect(() => {
    stateRef.current = raw
  }, [raw])

  const pillarOrderRef = useRef(pillarOrder)
  useEffect(() => {
    pillarOrderRef.current = pillarOrder
  }, [pillarOrder])

  const identityRef = useRef(identity)
  useEffect(() => {
    identityRef.current = identity
  }, [identity])

  // The API is the real gate on writes. This ref stops a viewer's click from
  // making a round trip only to collect a 403, and stops local state from
  // briefly showing a change the server will refuse.
  const canWriteRef = useRef(canWrite)
  useEffect(() => {
    canWriteRef.current = canWrite
  }, [canWrite])

  const canAdminRef = useRef(canAdmin)
  useEffect(() => {
    canAdminRef.current = canAdmin
  }, [canAdmin])

  const flash = useCallback((next: Notice, ms = 4500) => {
    setNotice(next)
    window.setTimeout(() => setNotice((current) => (current === next ? null : current)), ms)
  }, [])

  // ── boot ──────────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    const unsubscribers: Array<() => void> = []

    void (async () => {
      try {
        const opened = await openStorage()
        const boot = await repository.bootstrap()
        if (cancelled) return

        setState(boot.state)
        setLog(boot.log)
        setSettings(boot.settings)
        setAccess(await repository.readAccess())
        if (cancelled) return
        setLoading(false)

        if (opened.degraded) {
          flash({
            tone: 'error',
            message:
              'This browser would not open a local database, so the tracker is running in memory. Changes will be lost when the tab closes. Export before you leave.',
          }, 12000)
        } else if (boot.seeded) {
          flash({
            tone: 'success',
            message: `Loaded the migrated snapshot: ${boot.state.projects.length} projects across ${boot.state.pillars.length} pillars.`,
          })
        }

        // Browser-only storage: remember where this data came from, or offer the newer monday dataset.
        if (opened.driver === 'indexeddb' && !opened.degraded) {
          const bundled = bundledSnapshot()
          if (boot.seeded) {
            writeMarker({ source: bundled.source, exportedAt: bundled.exportedAt })
          } else {
            setDatasetOffer(
              decideDatasetOffer(
                { source: bundled.source, exportedAt: bundled.exportedAt, projects: bundled.state.projects.length },
                readMarker(),
                boot.state.projects.length,
              ),
            )
          }
        }

        unsubscribers.push(repository.subscribeState((next) => next && setState(next)))
        unsubscribers.push(repository.subscribeLog(setLog))
        unsubscribers.push(repository.subscribeSettings(setSettings))
        unsubscribers.push(repository.subscribeAccess(setAccess))
        // The "monday data as of" line. Not worth failing the boot over.
        repository.readSyncInfo().then((info) => !cancelled && setSyncInfo(info), () => undefined)
        unsubscribers.push(repository.subscribeSync(setSyncInfo))
        repository.readPillarOrder().then((order) => !cancelled && setPillarOrder(order), () => undefined)
        unsubscribers.push(repository.subscribePillarOrder(setPillarOrder))
        unsubscribers.push(storage.onStatusChange(setStorageStatus))
      } catch (error) {
        if (cancelled) return
        setLoading(false)
        flash({
          tone: 'error',
          message: error instanceof Error ? error.message : 'Could not open local storage.',
        }, 12000)
      }
    })()

    return () => {
      cancelled = true
      unsubscribers.forEach((off) => off())
    }
  }, [repository, flash])

  // ── persistence primitives ────────────────────────────────────────────
  const persist = useCallback(
    async (next: TrackerState): Promise<boolean> => {
      if (!canWriteRef.current) {
        flash({ tone: 'error', message: 'You have view-only access to this tracker.' })
        return false
      }
      setState(next)
      stateRef.current = next
      const result = await repository.saveState(next)
      if (!result.ok) {
        if (result.theirs) {
          setState(result.theirs)
          stateRef.current = result.theirs
        }
        flash({ tone: 'error', message: 'Another window saved first. Your view was refreshed; reapply the change.' })
        return false
      }
      return true
    },
    [repository, flash],
  )

  const appendLog = useCallback(
    async (entry: Omit<LogEntry, 'id' | 'timestamp' | 'editedById' | 'editedByName'>) => {
      const full: LogEntry = {
        ...entry,
        id: uid('log'),
        timestamp: nowISO(),
        editedById: identityRef.current.id,
        editedByName: identityRef.current.name,
      }
      const entries = await repository.appendLog(full)
      setLog(entries)
    },
    [repository],
  )

  const stamp = useCallback(
    (project: Project): Pick<Project, 'updatedAt' | 'updatedById' | 'updatedByName'> => ({
      updatedAt: nowISO(),
      updatedById: identityRef.current.id,
      updatedByName: identityRef.current.name || project.updatedByName,
    }),
    [],
  )

  // ── write-back to monday ──────────────────────────────────────────────
  // While monday is live, a change to a linked pillar, initiative or project goes through the
  // server: it writes monday first and the tracker second (structureApi.ts), so the two stay in
  // step and the next pull finds the record already linked and adds no copy.
  const structureApi: StructureApi = useMemo(() => createStructureApi({ apiBase: apiBaseUrl(), headers: apiHeaders }), [])

  /** Pulls the state the server just wrote, so the screen shows it before the live stream does. */
  const reloadState = useCallback(async () => {
    const fresh = await repository.readState()
    if (fresh) {
      setState(fresh)
      stateRef.current = fresh
    }
  }, [repository])

  const failNotice = useCallback(
    (error: unknown) => flash({ tone: 'error', message: error instanceof Error ? error.message : 'monday.com did not accept the change.' }, 9000),
    [flash],
  )

  // ── project field editing (with conflict detection) ───────────────────
  const commitField = useCallback(
    async (
      base: TrackerState,
      projectId: string,
      field: ProjectFieldKey,
      value: ProjectFieldValue,
      previous: ProjectFieldValue,
    ) => {
      const project = base.projects.find((candidate) => candidate.id === projectId)
      if (!project) return
      if (!canWriteRef.current) {
        flash({ tone: 'error', message: 'You have view-only access to this tracker.' })
        return
      }
      if (field === 'mondayBoardUrl' && String(value).trim() && !safeWebUrl(String(value))) {
        flash({ tone: 'error', message: 'The monday.com board link must be a web address that starts with https://.' })
        return
      }

      // Linked project while monday is live: the server writes monday first, then the tracker and
      // the change log. A refusal from monday leaves both untouched and the toast says why.
      if (pushesToMonday(project, field, runtimeInfo().mondayLive)) {
        try {
          const saved = await structureApi.updateProject(projectId, { [field]: value })
          await reloadState()
          if (saved.trackerOnly?.length) {
            flash({ tone: 'info', message: `${FIELD_LABELS[field] ?? field} was saved in WiseTrack only: this project's monday.com board has no column for it.` }, 9000)
          }
        } catch (error) {
          await reloadState().catch(() => undefined)
          failNotice(error)
        }
        return
      }

      const next: TrackerState = {
        ...base,
        projects: base.projects.map((candidate) =>
          candidate.id === projectId
            ? ({ ...candidate, [field]: value, ...stamp(candidate) } as Project)
            : candidate,
        ),
      }

      const saved = await persist(next)
      if (saved && previous !== value) {
        await appendLog({
          projectId,
          projectTitle: project.title,
          field: FIELD_LABELS[field] ?? field,
          fieldKey: field,
          oldValue: String(previous ?? ''),
          newValue: String(value ?? ''),
        })
      }
    },
    [persist, appendLog, stamp, flash, structureApi, reloadState, failNotice],
  )

  const updateProjectField = useCallback(
    async (projectId: string, field: ProjectFieldKey, value: ProjectFieldValue, baseline: ProjectFieldValue) => {
      const fresh = (await repository.readState()) ?? stateRef.current
      const live = fresh.projects.find((candidate) => candidate.id === projectId)
      const liveValue = ((live ? live[field] : baseline) ?? '') as ProjectFieldValue

      // Someone changed this field to a third value while the field was open.
      if (liveValue !== (baseline ?? '') && liveValue !== value) {
        setConflict({ projectId, field, mine: value, theirs: liveValue })
        return
      }
      await commitField(fresh, projectId, field, value, liveValue)
    },
    [repository, commitField],
  )

  const resolveConflict = useCallback(
    async (choice: 'mine' | 'theirs') => {
      if (!conflict) return
      const base = stateRef.current
      const project = base.projects.find((candidate) => candidate.id === conflict.projectId)
      const previous = (project ? project[conflict.field] : '') as ProjectFieldValue
      const value = choice === 'mine' ? conflict.mine : conflict.theirs
      setConflict(null)
      await commitField(base, conflict.projectId, conflict.field, value, previous)
    },
    [conflict, commitField],
  )

  const restoreFromLog = useCallback(
    async (entry: LogEntry) => {
      if (!entry.fieldKey) return
      const field = entry.fieldKey as ProjectFieldKey
      const base = stateRef.current
      const project = base.projects.find((candidate) => candidate.id === entry.projectId)
      if (!project) return
      const value: ProjectFieldValue = field === 'progress' ? Number(entry.oldValue) : entry.oldValue
      await commitField(base, entry.projectId, field, value, project[field] as ProjectFieldValue)
    },
    [commitField],
  )

  // ── structure ─────────────────────────────────────────────────────────
  // Creating pillars and initiatives is for admins. Editors (project owners) add projects to an
  // existing initiative and edit projects, and may edit names, owners, quarters, the scope statement
  // and an initiative's pillar. In test mode, and for records the tracker made before monday was
  // connected, the change is saved here; otherwise it goes through the server (see above).
  const requireAdmin = useCallback(
    (what: string): boolean => {
      if (canAdminRef.current) return true
      flash({ tone: 'info', message: `Only a tracker admin can add ${what}.` })
      return false
    },
    [flash],
  )

  const structureLog = useCallback(
    (field: string, oldValue: string, newValue: string) =>
      appendLog({ projectId: '', projectTitle: '(structure)', field, fieldKey: '', oldValue, newValue }),
    [appendLog],
  )

  const createdNotice = useCallback(
    (what: string, title: string, created: { linkedExisting: boolean; warnings?: string[] }) => {
      const base = created.linkedExisting
        ? `${what} “${title}” already existed in monday.com, so the tracker linked to it instead of making a copy.`
        : `${what} “${title}” was created in monday.com and the tracker.`
      flash({ tone: 'success', message: [base, ...(created.warnings ?? [])].join(' ') }, created.warnings?.length ? 9000 : 4500)
    },
    [flash],
  )

  const addPillar = useCallback(
    async (title: string, owner: string): Promise<string | undefined> => {
      if (!title.trim() || !requireAdmin('pillars')) return undefined
      if (runtimeInfo().mondayLive) {
        try {
          const created = await structureApi.createPillar({ title: title.trim(), owner: owner.trim() })
          await reloadState()
          createdNotice('Pillar', title.trim(), created)
          return created.id
        } catch (error) {
          failNotice(error)
          return undefined
        }
      }
      const base = stateRef.current
      const pillar: Pillar = { id: uid('obj'), title: title.trim(), owner: owner.trim() }
      if (!(await persist({ ...base, pillars: [...base.pillars, pillar] }))) return undefined
      await structureLog('Pillar added', '', pillar.title)
      return pillar.id
    },
    [persist, structureLog, requireAdmin, structureApi, reloadState, createdNotice, failNotice],
  )

  const updatePillar = useCallback(
    async (id: string, patch: PillarPatch): Promise<boolean> => {
      const base = stateRef.current
      const before = base.pillars.find((pillar) => pillar.id === id)
      if (!before) return false
      if (!canWriteRef.current) {
        flash({ tone: 'error', message: 'You have view-only access to this tracker.' })
        return false
      }
      if (patch.title !== undefined && !patch.title.trim()) {
        flash({ tone: 'error', message: 'A pillar needs a name.' })
        return false
      }
      if (runtimeInfo().mondayLive && before.mondayId) {
        try {
          await structureApi.updatePillar(id, patch)
          await reloadState()
          return true
        } catch (error) {
          failNotice(error)
          return false
        }
      }
      const after = { ...before, ...patch }
      if (!(await persist({ ...base, pillars: base.pillars.map((pillar) => (pillar.id === id ? after : pillar)) }))) return false
      if (before.title !== after.title) await structureLog('Pillar renamed', before.title, after.title)
      if (before.owner !== after.owner) await structureLog(`Pillar owner (${after.title})`, before.owner, after.owner)
      return true
    },
    [persist, structureLog, structureApi, reloadState, failNotice, flash],
  )

  const deletePillar = useCallback(
    async (id: string) => {
      const base = stateRef.current
      const pillar = base.pillars.find((candidate) => candidate.id === id)
      if (structureLocked(pillar, runtimeInfo().mondayLive)) {
        flash({ tone: 'info', message: structureMessage('Pillars') })
        return
      }
      const initiativeIds = new Set(
        base.initiatives.filter((initiative) => initiative.pillarId === id).map((initiative) => initiative.id),
      )
      const next: TrackerState = {
        ...base,
        pillars: base.pillars.filter((candidate) => candidate.id !== id),
        initiatives: base.initiatives.filter((initiative) => initiative.pillarId !== id),
        projects: base.projects.filter((project) => !initiativeIds.has(project.initiativeId)),
      }
      if (await persist(next)) {
        await appendLog({
          projectId: '',
          projectTitle: '(structure)',
          field: 'Pillar deleted',
          fieldKey: '',
          oldValue: pillar?.title ?? '',
          newValue: '',
        })
      }
    },
    [persist, appendLog, flash],
  )

  const addInitiative = useCallback(
    async (pillarId: string, input: NewInitiativeInput): Promise<string | undefined> => {
      if (!input.title.trim() || !pillarId || !requireAdmin('initiatives')) return undefined
      const fields = {
        title: input.title.trim(),
        scope: (input.scope ?? '').trim(),
        businessOwner: input.businessOwner.trim(),
        executionOwner: input.executionOwner.trim(),
        startQuarter: input.startQuarter.trim(),
        endQuarter: input.endQuarter.trim(),
      }
      if (runtimeInfo().mondayLive) {
        try {
          const created = await structureApi.createInitiative({ pillarId, ...fields })
          await reloadState()
          createdNotice('Initiative', fields.title, created)
          return created.id
        } catch (error) {
          failNotice(error)
          return undefined
        }
      }
      const base = stateRef.current
      const initiative: Initiative = { id: uid('init'), pillarId, ...fields }
      if (!(await persist({ ...base, initiatives: [...base.initiatives, initiative] }))) return undefined
      await structureLog('Initiative added', '', initiative.title)
      return initiative.id
    },
    [persist, structureLog, requireAdmin, structureApi, reloadState, createdNotice, failNotice],
  )

  const updateInitiative = useCallback(
    async (id: string, patch: InitiativePatch): Promise<boolean> => {
      const base = stateRef.current
      const before = base.initiatives.find((initiative) => initiative.id === id)
      if (!before) return false
      if (!canWriteRef.current) {
        flash({ tone: 'error', message: 'You have view-only access to this tracker.' })
        return false
      }
      if (patch.title !== undefined && !patch.title.trim()) {
        flash({ tone: 'error', message: 'An initiative needs a name.' })
        return false
      }
      if (runtimeInfo().mondayLive && before.mondayId) {
        try {
          await structureApi.updateInitiative(id, patch)
          await reloadState()
          return true
        } catch (error) {
          failNotice(error)
          return false
        }
      }
      const after: Initiative = { ...before, ...patch }
      if (!(await persist({ ...base, initiatives: base.initiatives.map((initiative) => (initiative.id === id ? after : initiative)) }))) return false
      const pillarName = (pid: string) => base.pillars.find((pillar) => pillar.id === pid)?.title ?? pid
      if (before.title !== after.title) await structureLog('Initiative renamed', before.title, after.title)
      if (before.pillarId !== after.pillarId) await structureLog(`Initiative pillar (${after.title})`, pillarName(before.pillarId), pillarName(after.pillarId))
      const labels: Array<[keyof Initiative, string]> = [
        ['scope', 'Scope statement'],
        ['businessOwner', 'Business owner'],
        ['executionOwner', 'Delivery owner'],
        ['startQuarter', 'Start quarter'],
        ['endQuarter', 'End quarter'],
      ]
      for (const [field, label] of labels) {
        if ((before[field] ?? '') !== (after[field] ?? '')) await structureLog(`${label} (${after.title})`, String(before[field] ?? ''), String(after[field] ?? ''))
      }
      return true
    },
    [persist, structureLog, structureApi, reloadState, failNotice, flash],
  )

  const deleteInitiative = useCallback(
    async (id: string) => {
      const base = stateRef.current
      const initiative = base.initiatives.find((candidate) => candidate.id === id)
      if (structureLocked(initiative, runtimeInfo().mondayLive)) {
        flash({ tone: 'info', message: structureMessage('Initiatives') })
        return
      }
      const next: TrackerState = {
        ...base,
        initiatives: base.initiatives.filter((candidate) => candidate.id !== id),
        projects: base.projects.filter((project) => project.initiativeId !== id),
      }
      if (await persist(next)) {
        await appendLog({
          projectId: '',
          projectTitle: '(structure)',
          field: 'Initiative deleted',
          fieldKey: '',
          oldValue: initiative?.title ?? '',
          newValue: '',
        })
      }
    },
    [persist, appendLog, flash],
  )

  const addProject = useCallback(
    async (initiativeId: string, input: NewProjectInput): Promise<string | undefined> => {
      if (!input.title.trim()) return undefined
      if (!canWriteRef.current) {
        flash({ tone: 'error', message: 'You have view-only access to this tracker.' })
        return undefined
      }
      const mondayBoardUrl = (input.mondayBoardUrl ?? '').trim()
      if (mondayBoardUrl && !safeWebUrl(mondayBoardUrl)) {
        flash({ tone: 'error', message: 'The monday.com board link must be a web address that starts with https://.' })
        return undefined
      }
      if (runtimeInfo().mondayLive) {
        try {
          const created = await structureApi.createProject({
            initiativeId,
            title: input.title.trim(),
            businessOwner: input.businessOwner.trim(),
            executionOwner: input.executionOwner.trim(),
            mondayBoardUrl,
          })
          await reloadState()
          createdNotice('Project', input.title.trim(), created)
          return created.id
        } catch (error) {
          failNotice(error)
          return undefined
        }
      }
      const base = stateRef.current
      const project: Project = {
        id: uid('proj'),
        initiativeId,
        title: input.title.trim(),
        businessOwner: input.businessOwner.trim(),
        executionOwner: input.executionOwner.trim(),
        projectManager: '',
        scope: '',
        trending: 'stable',
        phase: '',
        validation: '',
        planLink: '',
        mondayBoardUrl,
        startDate: '',
        originalEndDate: '',
        forecastEndDate: '',
        nextMilestone: '',
        nextMilestoneDate: '',
        dependencies: '',
        keyRisk: '',
        decisionNeeded: '',
        decisionOutcome: '',
        rag: 'green',
        progress: 0,
        updatedAt: nowISO(),
        updatedById: identityRef.current.id,
        updatedByName: identityRef.current.name,
        issues: [],
      }
      if (!(await persist({ ...base, projects: [...base.projects, project] }))) return undefined
      await appendLog({
        projectId: project.id,
        projectTitle: project.title,
        field: 'Project added',
        fieldKey: '',
        oldValue: '',
        newValue: project.title,
      })
      return project.id
    },
    [persist, appendLog, flash, structureApi, reloadState, createdNotice, failNotice],
  )

  /**
   * Saves the Update project panel: every changed field in one go, or nothing.
   * On a linked project while monday is live the whole change goes through the server, which writes
   * monday first, then the tracker and the change log. Otherwise it is one save here.
   * `baseline` holds what each field showed when the person first changed it; a field someone else
   * has since moved to another value stops the save (see projectUpdate.ts).
   */
  const updateProject = useCallback(
    async (projectId: string, changes: ProjectDraft, baseline: ProjectDraft = {}): Promise<ProjectUpdateResult> => {
      const failed = (message: string): ProjectUpdateResult => {
        flash({ tone: 'error', message }, 9000)
        return { status: 'failed' }
      }
      if (!canWriteRef.current) return failed('You have view-only access to this tracker.')
      const fresh = (await repository.readState()) ?? stateRef.current
      const stored = fresh.projects.find((candidate) => candidate.id === projectId)
      if (!stored) return failed('This project no longer exists. Nothing was saved.')

      const plan = planProjectUpdate(stored, changes, baseline)
      if (plan.conflicts.length > 0) {
        setState(fresh)
        stateRef.current = fresh
        return { status: 'conflict', fields: plan.conflicts }
      }
      const patch: ProjectDraft = plan.patch.title === undefined ? plan.patch : { ...plan.patch, title: String(plan.patch.title).trim() }
      const fields = Object.keys(patch) as ProjectDraftKey[]
      if (fields.length === 0) return { status: 'saved' }
      if (patch.title === '') return failed('A project needs a name. Nothing was saved.')
      const boardUrl = String(patch.mondayBoardUrl ?? '').trim()
      if (boardUrl && !safeWebUrl(boardUrl)) return failed('The monday.com board link must be a web address that starts with https://. Nothing was saved.')

      if (runtimeInfo().mondayLive && stored.mondayId) {
        try {
          const saved = await structureApi.updateProject(projectId, patch as ProjectInput)
          await reloadState()
          const only = (saved.trackerOnly ?? []).map((field) => FIELD_LABELS[field as ProjectFieldKey] ?? field)
          flash(
            only.length > 0
              ? { tone: 'info', message: `Saved. ${only.join(', ')} ${only.length === 1 ? 'was' : 'were'} saved in WiseTrack only: this project's monday.com board has no column for ${only.length === 1 ? 'it' : 'them'}.` }
              : { tone: 'success', message: saved.pushedToMonday ? 'Saved to monday.com and WiseTrack.' : 'Saved.' },
            only.length > 0 ? 9000 : 4500,
          )
          return { status: 'saved' }
        } catch (error) {
          await reloadState().catch(() => undefined)
          failNotice(error)
          return { status: 'failed' }
        }
      }

      const next: TrackerState = {
        ...fresh,
        projects: fresh.projects.map((candidate) => (candidate.id === projectId ? ({ ...candidate, ...patch, ...stamp(candidate) } as Project) : candidate)),
      }
      if (!(await persist(next))) return { status: 'failed' }
      const projectTitle = String(patch.title ?? stored.title)
      // One log line per field, written in order so none overwrites another.
      await fields.reduce(
        (done, field) =>
          done.then(() =>
            appendLog({
              projectId,
              projectTitle,
              field: field === 'title' ? 'Title' : (FIELD_LABELS[field] ?? field),
              fieldKey: field,
              oldValue: String(stored[field] ?? ''),
              newValue: String(patch[field] ?? ''),
            }),
          ),
        Promise.resolve(),
      )
      flash({ tone: 'success', message: 'Saved.' })
      return { status: 'saved' }
    },
    [repository, persist, appendLog, stamp, flash, structureApi, reloadState, failNotice],
  )

  const deleteProject = useCallback(
    async (id: string) => {
      const base = stateRef.current
      const project = base.projects.find((candidate) => candidate.id === id)
      if (structureLocked(project, runtimeInfo().mondayLive)) {
        flash({ tone: 'info', message: structureMessage('Projects') })
        return
      }
      if (await persist({ ...base, projects: base.projects.filter((candidate) => candidate.id !== id) })) {
        await appendLog({
          projectId: id,
          projectTitle: project?.title ?? '',
          field: 'Project deleted',
          fieldKey: '',
          oldValue: project?.title ?? '',
          newValue: '',
        })
      }
    },
    [persist, appendLog, flash],
  )

  // ── issues ────────────────────────────────────────────────────────────
  const mapProject = useCallback(
    async (projectId: string, change: (project: Project) => Project) => {
      const base = stateRef.current
      const next: TrackerState = {
        ...base,
        projects: base.projects.map((project) => (project.id === projectId ? change(project) : project)),
      }
      return persist(next)
    },
    [persist],
  )

  const addIssue = useCallback(
    async (projectId: string, title: string) => {
      const project = stateRef.current.projects.find((candidate) => candidate.id === projectId)
      if (!project || !title.trim()) return
      const saved = await mapProject(projectId, (current) => ({
        ...current,
        issues: [...current.issues, { id: uid('iss'), title: title.trim(), severity: 'medium', status: 'open' }],
        ...stamp(current),
      }))
      if (saved) {
        await appendLog({
          projectId,
          projectTitle: project.title,
          field: 'Issue logged',
          fieldKey: '',
          oldValue: '',
          newValue: title.trim(),
        })
      }
    },
    [mapProject, appendLog, stamp],
  )

  const toggleIssue = useCallback(
    async (projectId: string, issueId: string, status: 'open' | 'resolved') => {
      const project = stateRef.current.projects.find((candidate) => candidate.id === projectId)
      const issue = project?.issues.find((candidate) => candidate.id === issueId)
      const saved = await mapProject(projectId, (current) => ({
        ...current,
        issues: current.issues.map((candidate) =>
          candidate.id === issueId ? { ...candidate, status } : candidate,
        ),
        ...stamp(current),
      }))
      if (saved) {
        await appendLog({
          projectId,
          projectTitle: project?.title ?? '',
          field: 'Issue status',
          fieldKey: '',
          oldValue: issue?.status ?? '',
          newValue: status,
        })
      }
    },
    [mapProject, appendLog, stamp],
  )

  const setIssueSeverity = useCallback(
    async (projectId: string, issueId: string, severity: Project['issues'][number]['severity']) => {
      await mapProject(projectId, (current) => ({
        ...current,
        issues: current.issues.map((candidate) =>
          candidate.id === issueId ? { ...candidate, severity } : candidate,
        ),
      }))
    },
    [mapProject],
  )

  const deleteIssue = useCallback(
    async (projectId: string, issueId: string) => {
      const project = stateRef.current.projects.find((candidate) => candidate.id === projectId)
      const issue = project?.issues.find((candidate) => candidate.id === issueId)
      const saved = await mapProject(projectId, (current) => ({
        ...current,
        issues: current.issues.filter((candidate) => candidate.id !== issueId),
      }))
      if (saved && issue) {
        await appendLog({
          projectId,
          projectTitle: project?.title ?? '',
          field: 'Issue removed',
          fieldKey: '',
          oldValue: issue.title,
          newValue: '',
        })
      }
    },
    [mapProject, appendLog],
  )

  // ── pillar order (admins only) ────────────────────────────────────────
  const writePillarOrder = useCallback(
    async (ids: string[], logValue: string): Promise<boolean> => {
      if (!canAdminRef.current) {
        flash({ tone: 'error', message: 'Only a tracker admin can change the pillar order.' })
        return false
      }
      const known = new Set(stateRef.current.pillars.map((pillar) => pillar.id))
      const clean = ids.filter((id) => known.has(id))
      const next: PillarOrder = { ids: clean, updatedAt: nowISO(), updatedByName: identityRef.current.name }
      const previous = pillarOrderRef.current
      setPillarOrder(clean.length > 0 ? next : null)
      try {
        await repository.savePillarOrder(next)
      } catch (error) {
        setPillarOrder(previous)
        flash({ tone: 'error', message: error instanceof Error ? error.message : 'The pillar order could not be saved.' })
        return false
      }
      await appendLog({
        projectId: '',
        projectTitle: '(structure)',
        field: 'Pillar order',
        fieldKey: '',
        oldValue: previous ? 'Custom order' : 'monday order',
        newValue: logValue,
      })
      return true
    },
    [repository, appendLog, flash],
  )

  const savePillarOrder = useCallback((ids: string[]) => writePillarOrder(ids, 'Custom order'), [writePillarOrder])
  const clearPillarOrder = useCallback(() => writePillarOrder([], 'monday order'), [writePillarOrder])

  // ── settings ──────────────────────────────────────────────────────────
  const setStaleThreshold = useCallback(
    async (days: number) => {
      if (!canWriteRef.current) return
      const value = Math.max(1, Math.round(Number(days) || 30))
      const next: Settings = { staleThresholdDays: value }
      setSettings(next)
      await repository.saveSettings(next)
    },
    [repository],
  )

  // ── access policy (admins only) ───────────────────────────────────────
  const saveAccess = useCallback(
    async (policy: AccessPolicy): Promise<boolean> => {
      if (!canAdminRef.current) {
        flash({ tone: 'error', message: 'Only a tracker admin can change access settings.' })
        return false
      }
      const next = normalizePolicy({ ...policy, updatedAt: nowISO(), updatedByName: identityRef.current.name })
      const previous = access
      setAccess(next)
      try {
        await repository.saveAccess(next)
        flash({ tone: 'success', message: 'Access settings saved.' })
        return true
      } catch (error) {
        setAccess(previous)
        flash({ tone: 'error', message: error instanceof Error ? error.message : 'Access settings could not be saved.' })
        return false
      }
    },
    [repository, flash, access],
  )

  // ── file in / file out ────────────────────────────────────────────────
  const exportData = useCallback(
    async (tag?: string) => {
      const file = await repository.exportAll(tag ? `app-export-${tag}` : 'app-export')
      const name = downloadAppFile(file, tag)
      flash({ tone: 'success', message: `Saved ${name}` })
      return file
    },
    [repository, flash],
  )

  const importData = useCallback(
    async (file: File, options: { backupFirst?: boolean } = {}) => {
      const { backupFirst = true } = options
      if (!canWriteRef.current) {
        flash({ tone: 'error', message: 'Importing replaces shared data, which needs editor access.' })
        return null
      }
      const parsed = await loadAppFile(file)
      if (backupFirst) await exportData('backup-before-import')
      await repository.replaceAll(parsed.file)
      rememberDataset(parsed.file)
      setState(parsed.file.state)
      setLog(parsed.file.log)
      setSettings(parsed.file.settings)
      await appendLog({
        projectId: '',
        projectTitle: '(entire tracker)',
        field: 'Bulk import',
        fieldKey: '',
        oldValue: 'previous data',
        newValue: file.name,
      })
      flash({
        tone: parsed.warnings.length ? 'info' : 'success',
        message: parsed.warnings.length
          ? `Imported ${parsed.file.state.projects.length} projects with ${parsed.warnings.length} repair(s): ${parsed.warnings[0]}`
          : `Imported ${parsed.file.state.projects.length} projects and ${parsed.file.log.length} log entries.`,
      })
      return parsed
    },
    [repository, exportData, appendLog, flash],
  )

  const resetToSnapshot = useCallback(async (): Promise<AppFile | null> => {
    if (!canWriteRef.current) {
      flash({ tone: 'error', message: 'Resetting replaces shared data, which needs editor access.' })
      return null
    }
    const file = await repository.resetToSnapshot()
    setState(file.state)
    setLog(file.log)
    setSettings(file.settings)
    rememberDataset(file)
    setDatasetOffer(null)
    flash({ tone: 'info', message: 'Reset to the migrated snapshot.' })
    return file
  }, [repository, flash])

  // ── browser-only: take the monday dataset this build carries ──────────
  const refreshFromBundledDataset = useCallback(async (): Promise<boolean> => {
    if (!canWriteRef.current) {
      flash({ tone: 'error', message: 'Replacing the data needs editor access.' })
      return false
    }
    try {
      await exportData('backup-before-monday-refresh')
      const file = await repository.resetToSnapshot()
      setState(file.state)
      setLog(file.log)
      setSettings(file.settings)
      rememberDataset(file)
      setDatasetOffer(null)
      await appendLog({
        projectId: '',
        projectTitle: '(entire tracker)',
        field: 'Dataset refresh',
        fieldKey: '',
        oldValue: 'previous browser data',
        newValue: file.source,
      })
      flash({
        tone: 'success',
        message: `Loaded the monday.com dataset: ${file.state.projects.length} projects across ${file.state.pillars.length} pillars.`,
      })
      return true
    } catch (error) {
      flash({ tone: 'error', message: error instanceof Error ? error.message : 'The dataset could not be loaded.' })
      return false
    }
  }, [repository, exportData, appendLog, flash])

  // ── monday.com sync (admin screen) ────────────────────────────────────
  /** Re-reads everything from storage after the sync changed it. */
  const reload = useCallback(async () => {
    const boot = await repository.bootstrap()
    setState(boot.state)
    stateRef.current = boot.state
    setLog(boot.log)
    setSettings(boot.settings)
  }, [repository])

  const mondaySync = useMemo<MondaySyncApi>(() => {
    const api = createMondaySync({
      repository,
      driver: () => storage.status.driver,
      isAdmin: () => canAdminRef.current,
      apiBase: apiBaseUrl(),
      headers: apiHeaders,
      download: (file, tag) => downloadAppFile(file, tag),
    })
    return {
      ...api,
      run: async (request) => {
        const result = await api.run(request)
        if (result.written) await reload()
        return result
      },
      restore: async (key, apply) => {
        const result = await api.restore(key, apply)
        if (result.written) await reload()
        return result
      },
    }
  }, [repository, reload])

  const keepMyDataset = useCallback(() => {
    if (datasetOffer) {
      writeMarker({ ...(readMarker() ?? { source: '', exportedAt: '' }), dismissed: datasetOffer.source })
    }
    setDatasetOffer(null)
  }, [datasetOffer])

  const askDatasetLater = useCallback(() => setDatasetOffer(null), [])

  return {
    state,
    log,
    settings,
    access,
    syncInfo,
    pillarOrder,
    loading,
    notice,
    conflict,
    storageStatus,
    datasetOffer,
    mondaySync,
    snapshotInfo: useMemo(() => {
      const file = bundledSnapshot()
      return { exportedAt: file.exportedAt, projects: file.state.projects.length }
    }, []),
    actions: {
      updateProjectField,
      resolveConflict,
      dismissConflict: () => setConflict(null),
      restoreFromLog,
      addPillar,
      updatePillar,
      deletePillar,
      addInitiative,
      updateInitiative,
      deleteInitiative,
      addProject,
      updateProject,
      deleteProject,
      addIssue,
      toggleIssue,
      setIssueSeverity,
      deleteIssue,
      setStaleThreshold,
      saveAccess,
      savePillarOrder,
      clearPillarOrder,
      exportData,
      importData,
      resetToSnapshot,
      refreshFromBundledDataset,
      keepMyDataset,
      askDatasetLater,
      dismissNotice: () => setNotice(null),
    },
  }
}

export type TrackerApi = ReturnType<typeof useTracker>
export type TrackerActions = TrackerApi['actions']
