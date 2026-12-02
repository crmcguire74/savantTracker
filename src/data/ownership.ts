// 🔗 Which project edits also go to monday.com.
//
// Project updates are made in WiseTrack. On a project linked to monday (it has a `mondayId`), the
// fields monday has a column for are written to monday first and to the tracker second, so the two
// stay in step and the next pull changes nothing. Issues, the decision made, the plan link and the
// monday.com board link are kept in the tracker only, as is everything on a project that is not
// linked.
//
// That only happens when the server talks to monday with its own token (`live`). In test mode (a
// browser-only build, or a server with no token) every edit is saved in the tracker alone.

import { SYNCED_FIELDS } from '../../server/monday/mapping'
import type { Project, ProjectFieldKey } from '../types'

const SYNCED = new Set<string>(SYNCED_FIELDS)

/** True for a field monday has a column for. */
export const isMondayField = (field: string): boolean => SYNCED.has(field)

/** True when saving this field on this project also writes it to monday.com. */
export const pushesToMonday = (project: Pick<Project, 'mondayId'> | undefined, field: ProjectFieldKey | 'title', live: boolean): boolean =>
  live && Boolean(project?.mondayId) && (field === 'title' || SYNCED.has(field))

/** Linked pillars, initiatives and projects cannot be deleted here while the sync is live: monday would bring them back. */
export const structureLocked = (record: { mondayId?: string } | undefined, live: boolean): boolean =>
  live && Boolean(record?.mondayId)

/** Link to the item on monday, or '' when the base address or the ids are missing. */
export const mondayItemUrl = (project: Pick<Project, 'mondayId' | 'mondayBoardId'> | undefined, baseUrl: string): string =>
  baseUrl && project?.mondayId && project.mondayBoardId
    ? `${baseUrl.replace(/\/+$/, '')}/boards/${project.mondayBoardId}/pulses/${project.mondayId}`
    : ''

/** '' or the address, when it is one a browser can safely open (http or https). */
export const safeWebUrl = (value: string | undefined): string => {
  const text = (value ?? '').trim()
  if (!text) return ''
  try {
    return ['http:', 'https:'].includes(new URL(text).protocol) ? text : ''
  } catch {
    return ''
  }
}

export const structureMessage = (what: string): string =>
  `${what} that are linked to monday.com cannot be deleted here. Remove them in monday.com, then an Admin runs a retire sync from the PMO page.`
