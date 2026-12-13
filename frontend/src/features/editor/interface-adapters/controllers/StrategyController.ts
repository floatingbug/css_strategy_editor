import { getStrategyErrorKey } from '@/features/strategies/services/strategyErrors'

import type { LoadStrategyResult } from '../../application/models/LoadStrategyResult'
import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import type {
  StrategyDtoLoader,
  StrategyPlayerColorSaver,
  StrategyStepSaver,
} from '../gateways/StrategyApiGateway'
import { toStrategyData } from '../mappers/toStrategyData'

/**
 * Orchestriert das Laden, Mappen und Erzeugen der Strategy-Entity sowie das
 * Speichern einzelner Schritt- und Spieler-Eigenschaften.
 */
export class StrategyController {
  constructor(
    private readonly strategyDtoLoader: StrategyDtoLoader,
    private readonly createStrategyEntityUseCase: CreateStrategyEntityUseCase,
    private readonly strategyStepSaver: StrategyStepSaver,
    private readonly strategyPlayerColorSaver: StrategyPlayerColorSaver,
  ) {}

  async loadStrategy(strategyId: string): Promise<LoadStrategyResult> {
    try {
      const strategyDto = await this.strategyDtoLoader.loadStrategyDto(strategyId)
      const strategyData = toStrategyData(strategyDto)
      const strategy = this.createStrategyEntityUseCase.execute(strategyData)

      return { strategy, errorKey: null }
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
      const strategyDto = await this.strategyStepSaver.updateStep({
        strategyId,
        stepId,
        payload: { name, order },
      })
      const strategyData = toStrategyData(strategyDto)
      const strategy = this.createStrategyEntityUseCase.execute(strategyData)

      return { strategy, errorKey: null }
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }

  async updatePlayerColor({
    strategyId,
    playerId,
    color,
  }: {
    strategyId: string
    playerId: string
    color: string
  }): Promise<LoadStrategyResult> {
    try {
      const strategyDto = await this.strategyPlayerColorSaver.updatePlayerColor({
        strategyId,
        playerId,
        payload: { color },
      })
      const strategyData = toStrategyData(strategyDto)
      const strategy = this.createStrategyEntityUseCase.execute(strategyData)

      return { strategy, errorKey: null }
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }
}
