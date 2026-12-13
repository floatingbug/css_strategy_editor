import type { TeamSide } from '../../domain/entities/strategy/Team'
import type { UtilityType } from '../../domain/valueObjects/Utility'

export interface StrategyPositionData {
  readonly x: number
  readonly y: number
}

export interface StrategyTeamPlayerData {
  readonly id: string
  readonly name: string
  readonly color?: string
  readonly utilities?: readonly UtilityType[]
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
  readonly position: StrategyPositionData
}

export interface StrategyUtilityData {
  readonly id: string
  readonly type: UtilityType
  readonly position: StrategyPositionData
  readonly playerId: string | null
}

export interface StrategyStepData {
  readonly id: string
  readonly name: string
  readonly order: number
  readonly playerPositions: readonly StrategyPlayerPositionData[]
  readonly botPositions: readonly StrategyBotPositionData[]
  readonly utilities: readonly StrategyUtilityData[]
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
