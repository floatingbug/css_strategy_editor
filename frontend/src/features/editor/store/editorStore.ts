import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import i18n from '@/app/i18n'

import type { PlayerCalloutChange } from '../editor/Editor'

/**
 * Präsentationszustand der Kartenfläche. Der Store kennt nur das Ergebnis der
 * Callout-Erkennung und keine Pixi- oder DOM-Details.
 */
export const useEditorStore = defineStore('editor', () => {
  const hasPlayer = ref(false)
  const calloutName = ref<string | null>(null)
  const calloutMatchType = ref<'exact' | 'nearest'>('exact')

  const calloutStatus = computed(() => {
    if (!hasPlayer.value) {
      return i18n.global.t('editor.noPlayerPlaced')
    }

    if (!calloutName.value) {
      return i18n.global.t('editor.noCalloutDetected')
    }

    return calloutMatchType.value === 'nearest'
      ? i18n.global.t('editor.nearestCalloutDetected', { name: calloutName.value })
      : i18n.global.t('editor.calloutDetected', { name: calloutName.value })
  })

  function applyCalloutChange({ area, matchType }: PlayerCalloutChange): void {
    hasPlayer.value = true
    calloutName.value = area?.name ?? null
    calloutMatchType.value = matchType
  }

  return {
    hasPlayer,
    calloutName,
    calloutMatchType,
    calloutStatus,
    applyCalloutChange,
  }
})
