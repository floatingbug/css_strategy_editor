import { getEquipmentCatalogApi } from '@/features/equipment/api/getEquipmentCatalogApi'
import { createBotApi } from '@/features/strategies/api/createBotApi'
import { createStepApi } from '@/features/strategies/api/createStepApi'
import { deleteBotApi } from '@/features/strategies/api/deleteBotApi'
import { deleteStepApi } from '@/features/strategies/api/deleteStepApi'
import { duplicateStepApi } from '@/features/strategies/api/duplicateStepApi'
import { getStrategyApi } from '@/features/strategies/api/getStrategyApi'
import { purchaseEquipmentApi } from '@/features/strategies/api/purchaseEquipmentApi'
import { updateBotApi } from '@/features/strategies/api/updateBotApi'
import { updateBotPositionApi } from '@/features/strategies/api/updateBotPositionApi'
import { updatePlayerApi } from '@/features/strategies/api/updatePlayerApi'
import { updateStepApi } from '@/features/strategies/api/updateStepApi'
import type {
  EquipmentCatalog,
  Strategy as StrategyDto,
  StrategyBotCreateRequest,
  StrategyBotUpdateRequest,
  StrategyPlayerUpdateRequest,
  StrategyPositionUpdateRequest,
  StrategyPurchaseRequest,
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

export interface StrategyStepManager {
  createStep(strategyId: string): Promise<StrategyDto>
  duplicateStep(input: { strategyId: string; stepId: string }): Promise<StrategyDto>
  deleteStep(input: { strategyId: string; stepId: string }): Promise<StrategyDto>
}

export interface StrategyPlayerSaver {
  updatePlayer(input: {
    strategyId: string
    playerId: string
    payload: StrategyPlayerUpdateRequest
  }): Promise<StrategyDto>
}

export interface StrategyBotPositionSaver {
  updateBotPosition(input: {
    strategyId: string
    stepId: string
    botId: string
    payload: StrategyPositionUpdateRequest
  }): Promise<StrategyDto>
}

export interface StrategyBotManager {
  createBot(input: { strategyId: string; payload: StrategyBotCreateRequest }): Promise<StrategyDto>
  updateBot(input: {
    strategyId: string
    botId: string
    payload: StrategyBotUpdateRequest
  }): Promise<StrategyDto>
  deleteBot(input: { strategyId: string; botId: string }): Promise<StrategyDto>
}

export interface EquipmentCatalogLoader {
  loadEquipmentCatalog(): Promise<EquipmentCatalog>
}

export interface StrategyPurchaseSaver {
  purchaseEquipment(input: {
    strategyId: string
    stepId: string
    playerId: string
    payload: StrategyPurchaseRequest
  }): Promise<StrategyDto>
}

/**
 * Kapselt den HTTP-Zugriff auf eine einzelne Strategie.
 */
export class StrategyApiGateway
  implements
    StrategyDtoLoader,
    StrategyStepSaver,
    StrategyStepManager,
    StrategyPlayerSaver,
    StrategyBotPositionSaver,
    StrategyBotManager,
    StrategyPurchaseSaver,
    EquipmentCatalogLoader
{
  loadStrategyDto(strategyId: string): Promise<StrategyDto> {
    return getStrategyApi(strategyId)
  }

  loadEquipmentCatalog(): Promise<EquipmentCatalog> {
    return getEquipmentCatalogApi()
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

  createStep(strategyId: string): Promise<StrategyDto> {
    return createStepApi(strategyId)
  }

  duplicateStep({
    strategyId,
    stepId,
  }: {
    strategyId: string
    stepId: string
  }): Promise<StrategyDto> {
    return duplicateStepApi(strategyId, stepId)
  }

  deleteStep({ strategyId, stepId }: { strategyId: string; stepId: string }): Promise<StrategyDto> {
    return deleteStepApi(strategyId, stepId)
  }

  updatePlayer({
    strategyId,
    playerId,
    payload,
  }: {
    strategyId: string
    playerId: string
    payload: StrategyPlayerUpdateRequest
  }): Promise<StrategyDto> {
    return updatePlayerApi(strategyId, playerId, payload)
  }

  purchaseEquipment({
    strategyId,
    stepId,
    playerId,
    payload,
  }: {
    strategyId: string
    stepId: string
    playerId: string
    payload: StrategyPurchaseRequest
  }): Promise<StrategyDto> {
    return purchaseEquipmentApi(strategyId, stepId, playerId, payload)
  }

  updateBotPosition({
    strategyId,
    stepId,
    botId,
    payload,
  }: {
    strategyId: string
    stepId: string
    botId: string
    payload: StrategyPositionUpdateRequest
  }): Promise<StrategyDto> {
    return updateBotPositionApi(strategyId, stepId, botId, payload)
  }

  createBot({
    strategyId,
    payload,
  }: {
    strategyId: string
    payload: StrategyBotCreateRequest
  }): Promise<StrategyDto> {
    return createBotApi(strategyId, payload)
  }

  updateBot({
    strategyId,
    botId,
    payload,
  }: {
    strategyId: string
    botId: string
    payload: StrategyBotUpdateRequest
  }): Promise<StrategyDto> {
    return updateBotApi(strategyId, botId, payload)
  }

  deleteBot({ strategyId, botId }: { strategyId: string; botId: string }): Promise<StrategyDto> {
    return deleteBotApi(strategyId, botId)
  }
}
