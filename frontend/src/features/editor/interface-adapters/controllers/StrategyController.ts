import { getStrategyErrorKey } from '@/features/strategies/services/strategyErrors'

import type { LoadStrategyResult } from '../../application/models/LoadStrategyResult'
import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import type { StrategyDtoLoader } from '../gateways/StrategyApiGateway'
import { toStrategyData } from '../mappers/toStrategyData'

/**
 * Orchestriert das Laden, Mappen und Erzeugen der Strategy-Entity.
 */
export class StrategyController {
  constructor(
    private readonly strategyDtoLoader: StrategyDtoLoader,
    private readonly createStrategyEntityUseCase: CreateStrategyEntityUseCase,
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
}
