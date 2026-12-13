import { describe, expect, it } from 'vitest'

import { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import type { PlayerPositionUpdatedMessage } from '../models/PlayerPositionUpdatedMessage'
import { ApplyPlayerPositionUpdateUseCase } from './ApplyPlayerPositionUpdateUseCase'

function message(
  overrides: Partial<PlayerPositionUpdatedMessage> = {},
): PlayerPositionUpdatedMessage {
  return {
    strategyId: 'strategy-1',
    stepId: 'step-1',
    playerId: 'player-1',
    position: new Position(0.4, 0.6),
    callout: null,
    calloutMatchType: null,
    confirmed: true,
    ...overrides,
  }
}

describe('ApplyPlayerPositionUpdateUseCase', () => {
  const useCase = new ApplyPlayerPositionUpdateUseCase('strategy-1', 'step-1')

  it('übernimmt eine bestätigte Position in den lokalen Spieler', () => {
    const player = new Player('player-1', 'Entry', 'de_test')

    const change = useCase.execute(player, message({ callout: 'Middle' }))

    expect(change).not.toBeNull()
    expect(change?.position.x).toBeCloseTo(0.4)
    expect(change?.position.y).toBeCloseTo(0.6)
    expect(change?.callout).toBe('Middle')
    expect(change?.calloutMatchType).toBeNull()
    expect(player.position?.x).toBeCloseTo(0.4)
    expect(player.position?.y).toBeCloseTo(0.6)
  })

  it('übernimmt auch vorläufige Positionen', () => {
    const player = new Player('player-1', 'Entry', 'de_test')

    const change = useCase.execute(player, message({ confirmed: false }))

    expect(change?.position.x).toBeCloseTo(0.4)
    expect(player.position?.x).toBeCloseTo(0.4)
  })

  it('ignoriert Nachrichten für andere Spieler, Schritte oder Strategien', () => {
    const player = new Player('player-1', 'Entry', 'de_test')

    expect(useCase.execute(player, message({ playerId: 'player-2' }))).toBeNull()
    expect(useCase.execute(player, message({ stepId: 'step-2' }))).toBeNull()
    expect(useCase.execute(player, message({ strategyId: 'strategy-2' }))).toBeNull()
    expect(player.position).toBeNull()
  })

  it('prüft den Kontext für Ablehnungen', () => {
    expect(useCase.matches('player-1', message())).toBe(true)
    expect(useCase.matches('player-2', message())).toBe(false)
  })
})
