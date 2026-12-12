import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import i18n from '@/app/i18n'

import type { CalloutMatchType } from '../application/models/CalloutMatchType'
import type { PlayerPositionChange } from '../application/models/PlayerPositionChange'

/**
 * Präsentationszustand der Kartenfläche. Der Store kennt nur das Ergebnis der
 * Positionsänderung und keine Pixi- oder DOM-Details.
 */
export const useEditorStore = defineStore('editor', () => {
  const hasPlayer = ref(false)
  const calloutName = ref<string | null>(null)
  const calloutMatchType = ref<CalloutMatchType | null>(null)

  const calloutStatus = computed(() => {
    if (!hasPlayer.value) {
      return i18n.global.t('editor.noPlayerPlaced')
    }

    if (!calloutName.value) {
      return i18n.global.t('editor.noCalloutDetected')
    }

    if (calloutMatchType.value === 'nearest') {
      return i18n.global.t('editor.nearestCalloutDetected', { name: calloutName.value })
    }

    return i18n.global.t('editor.calloutDetected', { name: calloutName.value })
  })

  function applyPlayerPositionChange({
    callout,
    calloutMatchType: matchType,
  }: PlayerPositionChange): void {
    hasPlayer.value = true
    calloutName.value = callout
    calloutMatchType.value = callout ? matchType : null
  }

  return {
    hasPlayer,
    calloutName,
    calloutMatchType,
    calloutStatus,
    applyPlayerPositionChange,
  }
})
