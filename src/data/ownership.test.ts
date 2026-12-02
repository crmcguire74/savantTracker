import { describe, expect, it } from 'vitest'

import { isMondayField, pushesToMonday, safeWebUrl, structureLocked } from './ownership'

describe('which edits go to monday', () => {
  it('sends synced fields and the title of a linked project to monday while the sync is live', () => {
    expect(pushesToMonday({ mondayId: '9001' }, 'rag', true)).toBe(true)
    expect(pushesToMonday({ mondayId: '9001' }, 'title', true)).toBe(true)
    expect(pushesToMonday({ mondayId: '9001' }, 'rag', false)).toBe(false)
  })

  it('keeps tracker-only fields and unlinked projects in the tracker', () => {
    expect(pushesToMonday({ mondayId: '9001' }, 'decisionOutcome', true)).toBe(false)
    expect(pushesToMonday({ mondayId: '9001' }, 'planLink', true)).toBe(false)
    expect(pushesToMonday({ mondayId: '9001' }, 'mondayBoardUrl', true)).toBe(false)
    expect(pushesToMonday({}, 'rag', true)).toBe(false)
    expect(pushesToMonday(undefined, 'rag', true)).toBe(false)
  })

  it('knows which fields monday has a column for', () => {
    expect(isMondayField('businessOwner')).toBe(true)
    expect(isMondayField('issues')).toBe(false)
    expect(isMondayField('mondayBoardUrl')).toBe(false)
  })

  it('still refuses to delete a linked record while the sync is live', () => {
    expect(structureLocked({ mondayId: '1' }, true)).toBe(true)
    expect(structureLocked({ mondayId: '1' }, false)).toBe(false)
    expect(structureLocked({}, true)).toBe(false)
  })
})

describe('safeWebUrl', () => {
  it('passes http and https addresses and drops everything else', () => {
    expect(safeWebUrl(' https://savant.monday.com/boards/42 ')).toBe('https://savant.monday.com/boards/42')
    expect(safeWebUrl('http://intranet/plan')).toBe('http://intranet/plan')
    expect(safeWebUrl('javascript:alert(1)')).toBe('')
    expect(safeWebUrl('boards/42')).toBe('')
    expect(safeWebUrl(undefined)).toBe('')
  })
})
