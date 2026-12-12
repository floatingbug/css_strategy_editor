import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import i18n from '@/app/i18n'

import { Position } from '../domain/valueObjects/Position'
import { useEditorStore } from './editorStore'

function change(callout: string | null) {
  return {
    playerId: 'player-1',
    position: new Position(0.5, 0.5),
    callout,
  }
}

describe('editorStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('startet ohne platzierten Spieler', () => {
    const store = useEditorStore()

    expect(store.hasPlayer).toBe(false)
    expect(store.calloutName).toBeNull()
    expect(store.calloutStatus).toBe(i18n.global.t('editor.noPlayerPlaced'))
  })

  it('speichert den Callout aus der Positionsänderung', () => {
    const store = useEditorStore()

    store.applyPlayerPositionChange(change('Middle'))

    expect(store.hasPlayer).toBe(true)
    expect(store.calloutName).toBe('Middle')
    expect(store.calloutStatus).toBe(i18n.global.t('editor.calloutDetected', { name: 'Middle' }))
  })

  it('behält den platzierten Spieler, wenn kein Callout geliefert wurde', () => {
    const store = useEditorStore()

    store.applyPlayerPositionChange(change(null))

    expect(store.hasPlayer).toBe(true)
    expect(store.calloutName).toBeNull()
    expect(store.calloutStatus).toBe(i18n.global.t('editor.noCalloutDetected'))
  })
})
