// 🧮 Working out one "Save" of the Update project panel. Pure: no storage, no React.
//
// The panel holds a draft (the fields the person changed) and, for each of those fields, the value
// it showed when they first touched it (the baseline). At save time the stored project may have
// moved on, so this decides two things:
//   patch      the drafted fields that really differ from what is stored now, which is all that
//              needs writing (and all that goes to monday.com).
//   conflicts  drafted fields someone else changed in the meantime to a third value. The save
//              stops so nobody's edit is replaced without the person knowing.

import type { Project, ProjectFieldKey, ProjectFieldValue } from '../types'

/** A project's name or any of its editable fields. */
export type ProjectDraftKey = ProjectFieldKey | 'title'
export type ProjectDraft = Partial<Record<ProjectDraftKey, ProjectFieldValue>>

export type ProjectUpdateResult =
  | { status: 'saved' }
  /** Someone else changed these fields while the panel was open. Nothing was saved. */
  | { status: 'conflict'; fields: ProjectDraftKey[] }
  /** Refused or failed. Nothing was saved, and a notice says why. */
  | { status: 'failed' }

const same = (a: unknown, b: unknown): boolean => String(a ?? '') === String(b ?? '')

const keysOf = (draft: ProjectDraft): ProjectDraftKey[] => Object.keys(draft) as ProjectDraftKey[]

export function planProjectUpdate(
  stored: Project,
  changes: ProjectDraft,
  baseline: ProjectDraft = {},
): { patch: ProjectDraft; conflicts: ProjectDraftKey[] } {
  const fields = keysOf(changes)
  return {
    patch: Object.fromEntries(fields.filter((field) => !same(stored[field], changes[field])).map((field) => [field, changes[field]])) as ProjectDraft,
    conflicts: fields.filter((field) => field in baseline && !same(stored[field], baseline[field]) && !same(stored[field], changes[field])),
  }
}

/** The draft after one field edit: the field is dropped again when it is back to the stored value. */
export function draftWith(draft: ProjectDraft, stored: Project, field: ProjectDraftKey, value: ProjectFieldValue): ProjectDraft {
  const rest = Object.fromEntries(Object.entries(draft).filter(([key]) => key !== field)) as ProjectDraft
  return same(stored[field], value) ? rest : { ...rest, [field]: value }
}
