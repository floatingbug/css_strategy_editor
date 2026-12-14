import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import i18n from '@/app/i18n'

import { Step } from '../domain/entities/strategy/Step'
import { Position } from '../domain/valueObjects/Position'
import { useEditorStore } from './editorStore'

function step(id: string, order: number, name = id): Step {
  return new Step(id, name, order)
}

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

  it('speichert Bot-Callouts getrennt von Spielern', () => {
    const store = useEditorStore()

    expect(store.botCalloutStatusFor('bot-1')).toBe(i18n.global.t('editor.noBotPlaced'))

    store.applyBotPositionChange({
      botId: 'bot-1',
      position: new Position(0.4, 0.6),
      callout: 'Middle',
      calloutMatchType: 'exact',
    })

    expect(store.calloutsByBotId['bot-1']).toEqual({
      callout: 'Middle',
      calloutMatchType: 'exact',
    })
    expect(store.botCalloutStatusFor('bot-1')).toBe(
      i18n.global.t('editor.calloutDetected', { name: 'Middle' }),
    )
    expect(store.calloutStatusFor('player-1')).toBe(i18n.global.t('editor.noPlayerPlaced'))
  })

  it('setzt Bot-Callouts beim Schritt-Wechsel zurück', () => {
    const store = useEditorStore()

    store.applyBotPositionChange({
      botId: 'bot-1',
      position: new Position(0.4, 0.6),
      callout: 'Middle',
      calloutMatchType: 'exact',
    })
    store.resetCallouts()

    expect(store.calloutsByBotId).toEqual({})
    expect(store.botCalloutStatusFor('bot-1')).toBe(i18n.global.t('editor.noBotPlaced'))
  })

  it('wählt nach dem Laden den ersten Schritt aus', () => {
    const store = useEditorStore()

    store.setSteps([step('step-2', 2), step('step-1', 1), step('step-3', 3)])

    expect(store.steps.map((entry) => entry.id)).toEqual(['step-1', 'step-2', 'step-3'])
    expect(store.selectedStepId).toBe('step-1')
    expect(store.selectedStep?.id).toBe('step-1')
    expect(store.selectedIndex).toBe(0)
    expect(store.totalSteps).toBe(3)
    expect(store.hasPrevious).toBe(false)
    expect(store.hasNext).toBe(true)
  })

  it('wechselt mit Previous und Next und begrenzt die Ränder', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1), step('step-2', 2), step('step-3', 3)])

    store.selectNext()
    expect(store.selectedStepId).toBe('step-2')
    expect(store.hasPrevious).toBe(true)
    expect(store.hasNext).toBe(true)

    store.selectNext()
    store.selectNext()
    expect(store.selectedStepId).toBe('step-3')
    expect(store.hasNext).toBe(false)

    store.selectPrevious()
    expect(store.selectedStepId).toBe('step-2')

    store.selectPrevious()
    store.selectPrevious()
    expect(store.selectedStepId).toBe('step-1')
    expect(store.hasPrevious).toBe(false)
  })

  it('behält die Auswahl bei einer neuen Reihenfolge', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1), step('step-2', 2), step('step-3', 3)])
    store.selectStep('step-2')

    store.setSteps([step('step-3', 1), step('step-2', 2), step('step-1', 3)])

    expect(store.selectedStepId).toBe('step-2')
    expect(store.selectedIndex).toBe(1)
  })

  it('wählt nach dem Löschen des ausgewählten Schritts die gleiche Position', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1), step('step-2', 2), step('step-3', 3)])
    store.selectStep('step-2')

    store.setSteps([step('step-1', 1), step('step-3', 2)])

    expect(store.selectedStepId).toBe('step-3')
  })

  it('wählt nach dem Löschen des letzten Schritts den vorherigen Schritt', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1), step('step-2', 2), step('step-3', 3)])
    store.selectStep('step-3')

    store.setSteps([step('step-1', 1), step('step-2', 2)])

    expect(store.selectedStepId).toBe('step-2')
  })

  it('behält die Auswahl beim Löschen eines anderen Schritts', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1), step('step-2', 2), step('step-3', 3)])
    store.selectStep('step-3')

    store.setSteps([step('step-1', 1), step('step-3', 2)])

    expect(store.selectedStepId).toBe('step-3')
  })

  it('wählt bei einer ungültigen ID die nächstgelegene Position', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1), step('step-2', 2), step('step-3', 3)])
    store.selectStep('step-2')

    store.setSteps([step('step-1', 1), step('step-3', 2), step('step-4', 3)])
    store.selectStep('step-3')
    store.setSteps([step('step-1', 1), step('step-4', 2)])

    expect(store.selectedStepId).toBe('step-4')
  })

  it('setzt die Auswahl bei einer leeren Strategie zurück', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1)])
    store.setSteps([])

    expect(store.selectedStepId).toBeNull()
    expect(store.selectedStep).toBeNull()
    expect(store.selectedIndex).toBe(-1)
    expect(store.hasPrevious).toBe(false)
    expect(store.hasNext).toBe(false)
  })

  it('ignoriert unbekannte Schritt-IDs', () => {
    const store = useEditorStore()

    store.setSteps([step('step-1', 1)])
    store.selectStep('step-9')

    expect(store.selectedStepId).toBe('step-1')
  })
})
