import type { TeamSide } from '../../domain/entities/strategy/Team'
import type { PlayerAction } from '../../domain/valueObjects/PlayerAction'
import type { UtilityType } from '../../domain/valueObjects/Utility'

export interface StrategyPositionData {
  readonly x: number
  readonly y: number
}

export interface StrategyTeamPlayerData {
  readonly id: string
  readonly name: string
  readonly color?: string
}

export interface StrategyBotData {
  readonly id: string
  readonly name: string
}

export interface StrategyPlayerPositionData {
  readonly playerId: string
  readonly position: StrategyPositionData | null
}

export interface StrategyBotPositionData {
  readonly botId: string
  readonly position: StrategyPositionData | null
}

export interface StrategyUtilityData {
  readonly id: string
  readonly type: UtilityType
  readonly position: StrategyPositionData
  readonly landingPosition?: StrategyPositionData
  readonly playerId: string | null
}

export interface StrategyWeaponInventoryData {
  readonly weaponId: string
  readonly ammoInMagazine: number
  readonly ammoInReserve: number
}

export interface StrategyUtilityInventoryData {
  readonly type: UtilityType
  readonly amount: number
}

export interface StrategyPlayerStateData {
  readonly playerId: string
  readonly health: number
  readonly armor: number
  readonly money: number
  readonly helmet: boolean
  readonly defuseKit: boolean
  readonly weapons: readonly StrategyWeaponInventoryData[]
  readonly utilities: readonly StrategyUtilityInventoryData[]
  readonly activeWeaponId: string | null
}

export interface StrategyBotStateData {
  readonly botId: string
  readonly health: number
  readonly armor: number
  readonly money: number
  readonly helmet: boolean
  readonly defuseKit: boolean
  readonly weapons: readonly StrategyWeaponInventoryData[]
  readonly utilities: readonly StrategyUtilityInventoryData[]
  readonly activeWeaponId: string | null
}

export interface StrategyStepData {
  readonly id: string
  readonly name: string
  readonly order: number
  readonly playerPositions: readonly StrategyPlayerPositionData[]
  readonly botPositions: readonly StrategyBotPositionData[]
  readonly utilities: readonly StrategyUtilityData[]
  readonly playerStates: readonly StrategyPlayerStateData[]
  readonly botStates: readonly StrategyBotStateData[]
  readonly actions: readonly PlayerAction[]
}

export interface StrategyTeamData {
  readonly id: string
  readonly side: TeamSide
  readonly players: readonly StrategyTeamPlayerData[]
}

/**
 * Gemappte Strategiedaten ohne Domain-Entities oder Value Objects.
 * Die Entity-Erzeugung übernimmt der CreateStrategyEntityUseCase.
 */
export interface StrategyData {
  readonly id: string
  readonly name: string
  readonly mapId: string
  readonly team: StrategyTeamData
  readonly bots: readonly StrategyBotData[]
  readonly steps: readonly StrategyStepData[]
  readonly createdAt: string
  readonly updatedAt: string
  readonly version: number
}
