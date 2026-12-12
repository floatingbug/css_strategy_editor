import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { ApiError } from '@/shared/api/apiFetch'
import type {
  Strategy as StrategyDto,
  StrategyCreateRequest,
  StrategySummary,
} from '@/shared/api/types'

import * as strategyService from '../services/strategyService'
import { useStrategyStore } from './strategyStore'

vi.mock('../services/strategyService')

function fullStrategy(overrides: Partial<StrategyDto> = {}): StrategyDto {
  return {
    id: 'strategy-1',
    name: 'Mirage A Execute',
    mapId: 'de_mirage',
    team: { id: 'team-1', side: 'T', players: [] },
    bots: [],
    steps: [],
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    version: 1,
    ...overrides,
  }
}

function strategy(overrides: Partial<StrategySummary> = {}): StrategySummary {
  return {
    id: 'strategy-1',
    name: 'Mirage A Execute',
    mapId: 'de_mirage',
    updatedAt: '2026-12-12T10:00:00.000Z',
    version: 1,
    ...overrides,
  }
}

describe('strategyStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('lädt Strategien', async () => {
    vi.mocked(strategyService.listStrategies).mockResolvedValue([strategy()])

    const store = useStrategyStore()
    await store.loadStrategies()

    expect(store.strategies).toHaveLength(1)
    expect(store.strategies[0]?.name).toBe('Mirage A Execute')
    expect(store.loading).toBe(false)
  })

  it('mappt Ladefehler', async () => {
    vi.mocked(strategyService.listStrategies).mockRejectedValue(new Error('offline'))

    const store = useStrategyStore()
    await store.loadStrategies()

    expect(store.errorKey).toBe('strategies.errors.network')
  })

  it('lädt eine einzelne Strategie', async () => {
    const loadedStrategyDto = fullStrategy({ mapId: 'de_dust2' })

    vi.mocked(strategyService.getStrategy).mockResolvedValue(loadedStrategyDto)

    const store = useStrategyStore()
    const result = await store.loadStrategyDto('strategy-1')

    expect(strategyService.getStrategy).toHaveBeenCalledWith('strategy-1')
    expect(result).toEqual(loadedStrategyDto)
    expect(store.currentStrategyDto).toEqual(loadedStrategyDto)
    expect(store.currentStrategyErrorKey).toBeNull()
    expect(store.currentStrategyLoading).toBe(false)
  })

  it('mappt Fehler beim Laden einer einzelnen Strategie', async () => {
    vi.mocked(strategyService.getStrategy).mockRejectedValue(new ApiError('missing', 404, {}))

    const store = useStrategyStore()
    const result = await store.loadStrategyDto('strategy-1')

    expect(result).toBeNull()
    expect(store.currentStrategyDto).toBeNull()
    expect(store.currentStrategyErrorKey).toBe('strategies.errors.notFound')
    expect(store.currentStrategyLoading).toBe(false)
  })

  it('löscht eine Strategie und entfernt sie aus der Liste', async () => {
    vi.mocked(strategyService.deleteStrategy).mockResolvedValue(null)

    const store = useStrategyStore()
    store.strategies = [strategy(), strategy({ id: 'strategy-2', name: 'Zweite' })]

    await store.deleteStrategy('strategy-1')

    expect(strategyService.deleteStrategy).toHaveBeenCalledWith('strategy-1')
    expect(store.strategies).toHaveLength(1)
    expect(store.strategies[0]?.id).toBe('strategy-2')
    expect(store.noticeKey).toBe('strategies.notices.deleted')
  })

  it('erstellt eine Strategie', async () => {
    const input: StrategyCreateRequest = {
      name: 'Neue Strategie',
      mapId: 'de_mirage',
      team: { id: 'team-1', side: 'T', players: [] },
      bots: [],
      steps: [],
    }
    vi.mocked(strategyService.createStrategy).mockResolvedValue(
      fullStrategy({ name: 'Neue Strategie' }),
    )

    const store = useStrategyStore()
    const result = await store.createStrategy(input)

    expect(strategyService.createStrategy).toHaveBeenCalledWith(input)
    expect(result?.name).toBe('Neue Strategie')
    expect(store.noticeKey).toBe('strategies.notices.created')
    expect(store.saving).toBe(false)
  })

  it('mappt Fehler beim Erstellen', async () => {
    vi.mocked(strategyService.createStrategy).mockRejectedValue(new ApiError('invalid', 400, {}))

    const store = useStrategyStore()
    const result = await store.createStrategy({
      name: '',
      mapId: 'de_mirage',
      team: { id: 'team-1', side: 'T', players: [] },
      bots: [],
      steps: [],
    })

    expect(result).toBeNull()
    expect(store.errorKey).toBe('strategies.errors.invalidInput')
  })

  it('mappt Fehler beim Löschen', async () => {
    vi.mocked(strategyService.deleteStrategy).mockRejectedValue(new ApiError('missing', 404, {}))

    const store = useStrategyStore()
    store.strategies = [strategy()]

    await store.deleteStrategy('strategy-1')

    expect(store.errorKey).toBe('strategies.errors.notFound')
    expect(store.strategies).toHaveLength(1)
  })
})
