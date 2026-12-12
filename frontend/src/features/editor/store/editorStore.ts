import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import i18n from '@/app/i18n'

import type { PlayerPositionChange } from '../application/models/PlayerPositionChange'

/**
 * Präsentationszustand der Kartenfläche. Der Store kennt nur das Ergebnis der
 * Positionsänderung und keine Pixi- oder DOM-Details.
 */
export const useEditorStore = defineStore('editor', () => {
  const hasPlayer = ref(false)
  const calloutName = ref<string | null>(null)

  const calloutStatus = computed(() => {
    if (!hasPlayer.value) {
      return i18n.global.t('editor.noPlayerPlaced')
    }

    if (!calloutName.value) {
      return i18n.global.t('editor.noCalloutDetected')
    }

    return i18n.global.t('editor.calloutDetected', { name: calloutName.value })
  })

  function applyPlayerPositionChange({ callout }: PlayerPositionChange): void {
    hasPlayer.value = true
    calloutName.value = callout
  }

  return {
    hasPlayer,
    calloutName,
    calloutStatus,
    applyPlayerPositionChange,
  }
})
