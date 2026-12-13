import { getStrategyApi } from '@/features/strategies/api/getStrategyApi'
import { updatePlayerColorApi } from '@/features/strategies/api/updatePlayerColorApi'
import { updateStepApi } from '@/features/strategies/api/updateStepApi'
import type {
  Strategy as StrategyDto,
  StrategyPlayerColorUpdateRequest,
  StrategyStepUpdateRequest,
} from '@/shared/api/types'

export interface StrategyDtoLoader {
  loadStrategyDto(strategyId: string): Promise<StrategyDto>
}

export interface StrategyStepSaver {
  updateStep(input: {
    strategyId: string
    stepId: string
    payload: StrategyStepUpdateRequest
  }): Promise<StrategyDto>
}

export interface StrategyPlayerColorSaver {
  updatePlayerColor(input: {
    strategyId: string
    playerId: string
    payload: StrategyPlayerColorUpdateRequest
  }): Promise<StrategyDto>
}

/**
 * Kapselt den HTTP-Zugriff auf eine einzelne Strategie.
 */
export class StrategyApiGateway
  implements StrategyDtoLoader, StrategyStepSaver, StrategyPlayerColorSaver
{
  loadStrategyDto(strategyId: string): Promise<StrategyDto> {
    return getStrategyApi(strategyId)
  }

  updateStep({
    strategyId,
    stepId,
    payload,
  }: {
    strategyId: string
    stepId: string
    payload: StrategyStepUpdateRequest
  }): Promise<StrategyDto> {
    return updateStepApi(strategyId, stepId, payload)
  }

  updatePlayerColor({
    strategyId,
    playerId,
    payload,
  }: {
    strategyId: string
    playerId: string
    payload: StrategyPlayerColorUpdateRequest
  }): Promise<StrategyDto> {
    return updatePlayerColorApi(strategyId, playerId, payload)
  }
}
