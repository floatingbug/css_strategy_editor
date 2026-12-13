import type { UtilityType } from '../../domain/valueObjects/Utility'

export interface PlayerUtilityItem {
  readonly id: UtilityType
}

export const PLAYER_UTILITIES: readonly PlayerUtilityItem[] = [
  { id: 'smoke' },
  { id: 'flash' },
  { id: 'molotov' },
  { id: 'he' },
]
