import { describe, expect, it } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import type { BotPositionUpdatedMessage } from '../models/BotPositionUpdatedMessage'
import { ApplyBotPositionUpdateUseCase } from './ApplyBotPositionUpdateUseCase'

function message(overrides: Partial<BotPositionUpdatedMessage> = {}): BotPositionUpdatedMessage {
  return {
    strategyId: 'strategy-1',
    stepId: 'step-1',
    botId: 'bot-1',
    position: new Position(0.4, 0.6),
    callout: null,
    calloutMatchType: null,
    confirmed: true,
    ...overrides,
  }
}

describe('ApplyBotPositionUpdateUseCase', () => {
  const useCase = new ApplyBotPositionUpdateUseCase('strategy-1', 'step-1')

  it('erzeugt eine Positionsänderung aus der Server-Nachricht', () => {
    const change = useCase.execute('bot-1', message({ callout: 'Middle' }))

    expect(change).not.toBeNull()
    expect(change?.botId).toBe('bot-1')
    expect(change?.position.x).toBeCloseTo(0.4)
    expect(change?.position.y).toBeCloseTo(0.6)
    expect(change?.callout).toBe('Middle')
    expect(change?.calloutMatchType).toBeNull()
  })

  it('übernimmt auch vorläufige Positionen', () => {
    const change = useCase.execute('bot-1', message({ confirmed: false }))

    expect(change?.position.x).toBeCloseTo(0.4)
  })

  it('ignoriert Nachrichten für andere Bots, Schritte oder Strategien', () => {
    expect(useCase.execute('bot-1', message({ botId: 'bot-2' }))).toBeNull()
    expect(useCase.execute('bot-1', message({ stepId: 'step-2' }))).toBeNull()
    expect(useCase.execute('bot-1', message({ strategyId: 'strategy-2' }))).toBeNull()
  })

  it('prüft den Kontext für Ablehnungen', () => {
    expect(useCase.matches('bot-1', message())).toBe(true)
    expect(useCase.matches('bot-2', message())).toBe(false)
  })
})
