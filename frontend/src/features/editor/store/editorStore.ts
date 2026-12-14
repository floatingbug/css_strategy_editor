import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'

import i18n from '@/app/i18n'

import type { Step } from '../domain/entities/strategy/Step'
import type { CalloutMatchType } from '../application/models/CalloutMatchType'
import type { BotPositionChange } from '../application/models/BotPositionChange'
import type { PlayerPositionChange } from '../application/models/PlayerPositionChange'

interface PlayerCalloutState {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
}

/**
 * Präsentationszustand des Editors. Der Store hält die lokale Step-Auswahl
 * und die Callouts pro Spieler; er kennt keine Pixi- oder DOM-Details.
 */
export const useEditorStore = defineStore('editor', () => {
  const calloutsByPlayerId = ref<Record<string, PlayerCalloutState>>({})
  const calloutsByBotId = ref<Record<string, PlayerCalloutState>>({})
  const steps = shallowRef<readonly Step[]>([])
  const selectedStepId = shallowRef<string | null>(null)
  const lastKnownIndex = ref(0)

  const orderedStepIds = computed(() => steps.value.map((step) => step.id))

  const selectedIndex = computed(() => {
    if (!selectedStepId.value) {
      return -1
    }

    return orderedStepIds.value.indexOf(selectedStepId.value)
  })

  const selectedStep = computed<Step | null>(() => {
    const index = selectedIndex.value

    return index === -1 ? null : (steps.value[index] ?? null)
  })

  const totalSteps = computed(() => steps.value.length)
  const hasPrevious = computed(() => selectedIndex.value > 0)
  const hasNext = computed(
    () => selectedIndex.value !== -1 && selectedIndex.value < steps.value.length - 1,
  )

  function setSteps(nextSteps: readonly Step[]): void {
    const ordered = [...nextSteps].sort((first, second) => first.order - second.order)

    steps.value = ordered

    if (ordered.length === 0) {
      selectedStepId.value = null
      lastKnownIndex.value = 0
      return
    }

    const currentIndex = selectedStepId.value
      ? ordered.findIndex((step) => step.id === selectedStepId.value)
      : -1

    if (currentIndex !== -1) {
      lastKnownIndex.value = currentIndex
      return
    }

    const index = Math.min(Math.max(lastKnownIndex.value, 0), ordered.length - 1)
    const step = ordered[index]

    selectedStepId.value = step?.id ?? null
    lastKnownIndex.value = index
  }

  function selectStep(stepId: string): void {
    const index = orderedStepIds.value.indexOf(stepId)

    if (index === -1) {
      return
    }

    selectedStepId.value = stepId
    lastKnownIndex.value = index
  }

  function selectPrevious(): void {
    const index = selectedIndex.value

    if (index <= 0) {
      return
    }

    selectStep(orderedStepIds.value[index - 1] ?? '')
  }

  function selectNext(): void {
    const index = selectedIndex.value

    if (index === -1 || index >= steps.value.length - 1) {
      return
    }

    selectStep(orderedStepIds.value[index + 1] ?? '')
  }

  function applyPlayerPositionChange({
    playerId,
    callout,
    calloutMatchType,
  }: PlayerPositionChange): void {
    calloutsByPlayerId.value = {
      ...calloutsByPlayerId.value,
      [playerId]: {
        callout,
        calloutMatchType: callout ? calloutMatchType : null,
      },
    }
  }

  function resetCallouts(): void {
    calloutsByPlayerId.value = {}
    calloutsByBotId.value = {}
  }

  function applyBotPositionChange({ botId, callout, calloutMatchType }: BotPositionChange): void {
    calloutsByBotId.value = {
      ...calloutsByBotId.value,
      [botId]: {
        callout,
        calloutMatchType: callout ? calloutMatchType : null,
      },
    }
  }

  function botCalloutStatusFor(botId: string): string {
    const entry = calloutsByBotId.value[botId]

    if (!entry) {
      return i18n.global.t('editor.noBotPlaced')
    }

    if (!entry.callout) {
      return i18n.global.t('editor.noCalloutDetected')
    }

    if (entry.calloutMatchType === 'nearest') {
      return i18n.global.t('editor.nearestCalloutDetected', { name: entry.callout })
    }

    return i18n.global.t('editor.calloutDetected', { name: entry.callout })
  }

  function calloutStatusFor(playerId: string): string {
    const entry = calloutsByPlayerId.value[playerId]

    if (!entry) {
      return i18n.global.t('editor.noPlayerPlaced')
    }

    if (!entry.callout) {
      return i18n.global.t('editor.noCalloutDetected')
    }

    if (entry.calloutMatchType === 'nearest') {
      return i18n.global.t('editor.nearestCalloutDetected', { name: entry.callout })
    }

    return i18n.global.t('editor.calloutDetected', { name: entry.callout })
  }

  return {
    calloutsByPlayerId,
    calloutsByBotId,
    steps,
    selectedStepId,
    selectedIndex,
    selectedStep,
    totalSteps,
    hasPrevious,
    hasNext,
    setSteps,
    selectStep,
    selectPrevious,
    selectNext,
    applyPlayerPositionChange,
    applyBotPositionChange,
    resetCallouts,
    calloutStatusFor,
    botCalloutStatusFor,
  }
})
