import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import i18n from '@/app/i18n'

import { MapArea } from '../domain/entities/mapArea/MapArea'
import { Player } from '../domain/entities/player/Player'
import { PlayerPosition } from '../domain/valueObjects/PlayerPosition'
import { useEditorStore } from './editorStore'

function createPlayer(): Player {
  return new Player('player-1', 'de_mirage', new PlayerPosition('player-1', 0.5, 0.5))
}

describe('editorStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('startet ohne platzierten Spieler', () => {
    const store = useEditorStore()

    expect(store.hasPlayer).toBe(false)
    expect(store.calloutName).toBeNull()
    expect(store.calloutMatchType).toBe('exact')
    expect(store.calloutStatus).toBe(i18n.global.t('editor.noPlayerPlaced'))
  })

  it('speichert einen exakten Callout', () => {
    const store = useEditorStore()

    store.applyCalloutChange({
      player: createPlayer(),
      area: new MapArea('middle', 'Middle', []),
      matchType: 'exact',
    })

    expect(store.hasPlayer).toBe(true)
    expect(store.calloutName).toBe('Middle')
    expect(store.calloutMatchType).toBe('exact')
    expect(store.calloutStatus).toBe(i18n.global.t('editor.calloutDetected', { name: 'Middle' }))
  })

  it('speichert den nächstgelegenen Callout', () => {
    const store = useEditorStore()

    store.applyCalloutChange({
      player: createPlayer(),
      area: new MapArea('middle', 'Middle', []),
      matchType: 'nearest',
    })

    expect(store.calloutStatus).toBe(
      i18n.global.t('editor.nearestCalloutDetected', { name: 'Middle' }),
    )
  })

  it('behält den platzierten Spieler, wenn kein Callout erkannt wurde', () => {
    const store = useEditorStore()

    store.applyCalloutChange({
      player: createPlayer(),
      area: null,
      matchType: 'exact',
    })

    expect(store.hasPlayer).toBe(true)
    expect(store.calloutName).toBeNull()
    expect(store.calloutStatus).toBe(i18n.global.t('editor.noCalloutDetected'))
  })
})
