import { describe, expect, it } from 'vitest'

import { makeProject } from '../test-fixtures'
import { draftWith, planProjectUpdate } from './projectUpdate'

describe('planProjectUpdate', () => {
  const stored = makeProject({ rag: 'green', progress: 40, keyRisk: 'Vendor', title: 'Owl' })

  it('keeps only the drafted fields that differ from what is stored', () => {
    const plan = planProjectUpdate(stored, { rag: 'red', progress: 40, keyRisk: 'Vendor', title: 'Owl 2' })
    expect(plan.patch).toEqual({ rag: 'red', title: 'Owl 2' })
    expect(plan.conflicts).toEqual([])
  })

  it('reports a field someone else moved to a third value since the person touched it', () => {
    const plan = planProjectUpdate(stored, { rag: 'red', progress: 60 }, { rag: 'amber', progress: 40 })
    expect(plan.conflicts).toEqual(['rag'])
  })

  it('is not a conflict when the other person chose the same value, or when no baseline was kept', () => {
    expect(planProjectUpdate(stored, { rag: 'green' }, { rag: 'amber' })).toEqual({ patch: {}, conflicts: [] })
    expect(planProjectUpdate(stored, { rag: 'red' }).conflicts).toEqual([])
  })

  it('treats a missing stored value as empty', () => {
    const old = { ...stored, mondayBoardUrl: undefined } as unknown as typeof stored
    expect(planProjectUpdate(old, { mondayBoardUrl: '' }).patch).toEqual({})
    expect(planProjectUpdate(old, { mondayBoardUrl: 'https://x' }, { mondayBoardUrl: '' }).conflicts).toEqual([])
  })
})

describe('draftWith', () => {
  const stored = makeProject({ rag: 'green', scope: 'Ship' })

  it('adds a changed field and replaces an earlier draft of it', () => {
    expect(draftWith({}, stored, 'rag', 'red')).toEqual({ rag: 'red' })
    expect(draftWith({ rag: 'red', scope: 'New' }, stored, 'rag', 'amber')).toEqual({ rag: 'amber', scope: 'New' })
  })

  it('drops a field that is back to the stored value, and never touches the draft it was given', () => {
    const draft = { rag: 'red' as const, scope: 'New' }
    expect(draftWith(draft, stored, 'rag', 'green')).toEqual({ scope: 'New' })
    expect(draft).toEqual({ rag: 'red', scope: 'New' })
  })
})
