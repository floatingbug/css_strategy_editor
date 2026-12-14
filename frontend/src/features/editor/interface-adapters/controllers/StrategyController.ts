import { getStrategyErrorKey } from '@/features/strategies/services/strategyErrors'
import type { Strategy as StrategyDto, StrategyPurchaseItem } from '@/shared/api/types'

import type { LoadEquipmentCatalogResult } from '../../application/models/LoadEquipmentCatalogResult'
import type { LoadStrategyResult } from '../../application/models/LoadStrategyResult'
import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import type {
  EquipmentCatalogLoader,
  StrategyBotManager,
  StrategyBotPositionSaver,
  StrategyDtoLoader,
  StrategyPlayerSaver,
  StrategyPurchaseSaver,
  StrategyStepManager,
  StrategyStepSaver,
} from '../gateways/StrategyApiGateway'
import { toStrategyData } from '../mappers/toStrategyData'
import type { Position } from '../../domain/valueObjects/Position'

/**
 * Orchestriert das Laden, Mappen und Erzeugen der Strategy-Entity sowie das
 * Speichern von Schritt- und Spieler-Eigenschaften.
 */
export class StrategyController {
  constructor(
    private readonly strategyDtoLoader: StrategyDtoLoader,
    private readonly createStrategyEntityUseCase: CreateStrategyEntityUseCase,
    private readonly strategyStepSaver: StrategyStepSaver,
    private readonly strategyPlayerSaver: StrategyPlayerSaver,
    private readonly strategyStepManager: StrategyStepManager,
    private readonly strategyPurchaseSaver: StrategyPurchaseSaver,
    private readonly equipmentCatalogLoader: EquipmentCatalogLoader,
    private readonly strategyBotPositionSaver: StrategyBotPositionSaver,
    private readonly strategyBotManager: StrategyBotManager,
  ) {}

  async loadStrategy(strategyId: string): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(this.strategyDtoLoader.loadStrategyDto(strategyId))
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async loadEquipmentCatalog(): Promise<LoadEquipmentCatalogResult> {
    try {
      return { catalog: await this.equipmentCatalogLoader.loadEquipmentCatalog(), errorKey: null }
    } catch (error) {
      return { catalog: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async purchaseEquipment({
    strategyId,
    stepId,
    playerId,
    items,
  }: {
    strategyId: string
    stepId: string
    playerId: string
    items: readonly StrategyPurchaseItem[]
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(
        this.strategyPurchaseSaver.purchaseEquipment({
          strategyId,
          stepId,
          playerId,
          payload: { items: items.map((item) => ({ ...item })) },
        }),
      )
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async updateStep({
    strategyId,
    stepId,
    name,
    order,
  }: {
    strategyId: string
    stepId: string
    name: string
    order: number
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(
        this.strategyStepSaver.updateStep({
          strategyId,
          stepId,
          payload: { name, order },
        }),
      )
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async createStep({ strategyId }: { strategyId: string }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(this.strategyStepManager.createStep(strategyId))
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async duplicateStep({
    strategyId,
    stepId,
  }: {
    strategyId: string
    stepId: string
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(this.strategyStepManager.duplicateStep({ strategyId, stepId }))
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async deleteStep({
    strategyId,
    stepId,
  }: {
    strategyId: string
    stepId: string
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(this.strategyStepManager.deleteStep({ strategyId, stepId }))
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async updatePlayer({
    strategyId,
    playerId,
    color,
  }: {
    strategyId: string
    playerId: string
    color: string
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(
        this.strategyPlayerSaver.updatePlayer({
          strategyId,
          playerId,
          payload: { color },
        }),
      )
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async updateBotPosition({
    strategyId,
    stepId,
    botId,
    position,
    version,
  }: {
    strategyId: string
    stepId: string
    botId: string
    position: Position
    version: number
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(
        this.strategyBotPositionSaver.updateBotPosition({
          strategyId,
          stepId,
          botId,
          payload: { position: { x: position.x, y: position.y }, version },
        }),
      )
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async createBot({
    strategyId,
    name,
  }: {
    strategyId: string
    name: string
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(
        this.strategyBotManager.createBot({ strategyId, payload: { name } }),
      )
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async updateBot({
    strategyId,
    botId,
    name,
  }: {
    strategyId: string
    botId: string
    name: string
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(
        this.strategyBotManager.updateBot({ strategyId, botId, payload: { name } }),
      )
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async deleteBot({
    strategyId,
    botId,
  }: {
    strategyId: string
    botId: string
  }): Promise<LoadStrategyResult> {
    try {
      return await this.toResult(this.strategyBotManager.deleteBot({ strategyId, botId }))
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  private async toResult(strategyDto: Promise<StrategyDto>) {
    const strategyData = toStrategyData(await strategyDto)
    const strategy = this.createStrategyEntityUseCase.execute(strategyData)

    return { strategy, errorKey: null }
  }
}
