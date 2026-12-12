import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import i18n from '@/app/i18n'

import { Position } from '../domain/valueObjects/Position'
import { useEditorStore } from './editorStore'

function change(
  playerId: string,
  callout: string | null,
  calloutMatchType: 'exact' | 'nearest' | null = 'exact',
) {
  return {
    playerId,
    position: new Position(0.5, 0.5),
    callout,
    calloutMatchType,
  }
}

describe('editorStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('startet ohne Callouts', () => {
    const store = useEditorStore()

    expect(store.calloutsByPlayerId).toEqual({})
    expect(store.calloutStatusFor('player-1')).toBe(i18n.global.t('editor.noPlayerPlaced'))
  })

  it('speichert Callouts pro Spieler', () => {
    const store = useEditorStore()

    store.applyPlayerPositionChange(change('player-1', 'Middle'))
    store.applyPlayerPositionChange(change('player-2', 'BombsiteA'))

    expect(store.calloutsByPlayerId['player-1']).toEqual({
      callout: 'Middle',
      calloutMatchType: 'exact',
    })
    expect(store.calloutsByPlayerId['player-2']).toEqual({
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })
    expect(store.calloutStatusFor('player-1')).toBe(
      i18n.global.t('editor.calloutDetected', { name: 'Middle' }),
    )
    expect(store.calloutStatusFor('player-2')).toBe(
      i18n.global.t('editor.calloutDetected', { name: 'BombsiteA' }),
    )
  })

  it('behält den platzierten Spieler, wenn kein Callout geliefert wurde', () => {
    const store = useEditorStore()

    store.applyPlayerPositionChange(change('player-1', null, null))

    expect(store.calloutsByPlayerId['player-1']).toEqual({
      callout: null,
      calloutMatchType: null,
    })
    expect(store.calloutStatusFor('player-1')).toBe(i18n.global.t('editor.noCalloutDetected'))
  })

  it('unterscheidet den nächstgelegenen Callout', () => {
    const store = useEditorStore()

    store.applyPlayerPositionChange(change('player-1', 'Middle', 'nearest'))

    expect(store.calloutStatusFor('player-1')).toBe(
      i18n.global.t('editor.nearestCalloutDetected', { name: 'Middle' }),
    )
  })
})
