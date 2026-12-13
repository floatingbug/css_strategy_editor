import { getStrategyErrorKey } from '@/features/strategies/services/strategyErrors'

import type { LoadStrategyResult } from '../../application/models/LoadStrategyResult'
import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import type { UtilityType } from '../../domain/valueObjects/Utility'
import type {
  StrategyDtoLoader,
  StrategyPlayerSaver,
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
    private readonly strategyPlayerSaver: StrategyPlayerSaver,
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

  async updatePlayer({
    strategyId,
    playerId,
    color,
    utilities,
  }: {
    strategyId: string
    playerId: string
    color?: string
    utilities?: readonly UtilityType[]
  }): Promise<LoadStrategyResult> {
    try {
      const strategyDto = await this.strategyPlayerSaver.updatePlayer({
        strategyId,
        playerId,
        payload: { color, utilities: utilities ? [...utilities] : undefined },
      })
      const strategyData = toStrategyData(strategyDto)
      const strategy = this.createStrategyEntityUseCase.execute(strategyData)

      return { strategy, errorKey: null }
    } catch (error) {
      return { strategy: null, errorKey: getStrategyErrorKey(error) }
    }
  }
}
