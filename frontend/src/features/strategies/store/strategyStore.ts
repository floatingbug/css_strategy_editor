import { defineStore } from 'pinia'

import type { Strategy, StrategyCreateRequest, StrategySummary } from '@/shared/api/types'

import { getStrategyErrorKey } from '../services/strategyErrors'
import * as strategyService from '../services/strategyService'

interface StrategyState {
  strategies: StrategySummary[]
  currentStrategy: Strategy | null
  loading: boolean
  currentLoading: boolean
  saving: boolean
  errorKey: string | null
  currentErrorKey: string | null
  noticeKey: string | null
}

export const useStrategyStore = defineStore('strategy', {
  state: (): StrategyState => ({
    strategies: [],
    currentStrategy: null,
    loading: false,
    currentLoading: false,
    saving: false,
    errorKey: null,
    currentErrorKey: null,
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

    async loadStrategy(strategyId: string): Promise<Strategy | null> {
      this.currentLoading = true
      this.currentErrorKey = null
      this.currentStrategy = null

      try {
        const strategy = await strategyService.getStrategy(strategyId)

        this.currentStrategy = strategy
        return strategy
      } catch (error) {
        this.currentErrorKey = getStrategyErrorKey(error)
        return null
      } finally {
        this.currentLoading = false
      }
    },

    clearCurrentStrategy(): void {
      this.currentStrategy = null
      this.currentErrorKey = null
    },

    async createStrategy(input: StrategyCreateRequest): Promise<Strategy | null> {
      this.saving = true
      this.clearFeedback()

      try {
        const strategy = await strategyService.createStrategy(input)

        this.noticeKey = 'strategies.notices.created'
        return strategy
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
        this.strategies = this.strategies.filter((strategy) => strategy.id !== strategyId)
        this.noticeKey = 'strategies.notices.deleted'
      } catch (error) {
        this.errorKey = getStrategyErrorKey(error)
      } finally {
        this.saving = false
      }
    },
  },
})
