import { defineStore } from 'pinia'

import type {
  Strategy as StrategyDto,
  StrategyCreateRequest,
  StrategySummary,
} from '@/shared/api/types'

import { getStrategyErrorKey } from '../services/strategyErrors'
import * as strategyService from '../services/strategyService'

interface StrategyState {
  strategies: StrategySummary[]
  loading: boolean
  saving: boolean
  errorKey: string | null
  noticeKey: string | null
}

export const useStrategyStore = defineStore('strategy', {
  state: (): StrategyState => ({
    strategies: [],
    loading: false,
    saving: false,
    errorKey: null,
    noticeKey: null,
  }),

  actions: {
    clearFeedback(): void {
      this.errorKey = null
      this.noticeKey = null
    },

    async loadStrategies(): Promise<void> {
      this.loading = true
      this.clearFeedback()

      try {
        this.strategies = await strategyService.listStrategies()
      } catch (error) {
        this.errorKey = getStrategyErrorKey(error)
      } finally {
        this.loading = false
      }
    },

    async createStrategy(input: StrategyCreateRequest): Promise<StrategyDto | null> {
      this.saving = true
      this.clearFeedback()

      try {
        const strategyDto = await strategyService.createStrategy(input)

        this.noticeKey = 'strategies.notices.created'
        return strategyDto
      } catch (error) {
        this.errorKey = getStrategyErrorKey(error)
        return null
      } finally {
        this.saving = false
      }
    },

    async deleteStrategy(strategyId: string): Promise<void> {
      this.saving = true
      this.clearFeedback()

      try {
        await strategyService.deleteStrategy(strategyId)
        this.strategies = this.strategies.filter(
          (strategySummary) => strategySummary.id !== strategyId,
        )
        this.noticeKey = 'strategies.notices.deleted'
      } catch (error) {
        this.errorKey = getStrategyErrorKey(error)
      } finally {
        this.saving = false
      }
    },
  },
})
