import { ref } from 'vue'
import { defineStore } from 'pinia'

import i18n from '@/app/i18n'

import type { CalloutMatchType } from '../application/models/CalloutMatchType'
import type { PlayerPositionChange } from '../application/models/PlayerPositionChange'

interface PlayerCalloutState {
  readonly callout: string | null
  readonly calloutMatchType: CalloutMatchType | null
}

/**
 * Präsentationszustand der Kartenfläche. Der Store hält die Callouts pro
 * Spieler und kennt keine Pixi- oder DOM-Details.
 */
export const useEditorStore = defineStore('editor', () => {
  const calloutsByPlayerId = ref<Record<string, PlayerCalloutState>>({})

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
    applyPlayerPositionChange,
    calloutStatusFor,
  }
})
