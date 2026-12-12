import { describe, expect, it } from 'vitest'

import { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import type { PlayerMoveContext } from '../models/MovePlayerMessage'
import type { PlayerPositionUpdatedMessage } from '../models/PlayerPositionUpdatedMessage'
import { ApplyPlayerPositionUpdateUseCase } from './ApplyPlayerPositionUpdateUseCase'

const context: PlayerMoveContext = {
  strategyId: 'strategy-1',
  stepId: 'step-1',
  playerId: 'player-1',
}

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
  it('übernimmt eine bestätigte Position in den lokalen Spieler', () => {
    const player = new Player('player-1', 'de_test')
    const useCase = new ApplyPlayerPositionUpdateUseCase(player, context)

    const change = useCase.execute(message({ callout: 'Middle' }))

    expect(change).not.toBeNull()
    expect(change?.position.x).toBeCloseTo(0.4)
    expect(change?.position.y).toBeCloseTo(0.6)
    expect(change?.callout).toBe('Middle')
    expect(change?.calloutMatchType).toBeNull()
    expect(player.position?.x).toBeCloseTo(0.4)
    expect(player.position?.y).toBeCloseTo(0.6)
  })

  it('übernimmt auch vorläufige Positionen', () => {
    const player = new Player('player-1', 'de_test')
    const useCase = new ApplyPlayerPositionUpdateUseCase(player, context)

    const change = useCase.execute(message({ confirmed: false }))

    expect(change?.position.x).toBeCloseTo(0.4)
    expect(player.position?.x).toBeCloseTo(0.4)
  })

  it('ignoriert Nachrichten für andere Spieler, Schritte oder Strategien', () => {
    const player = new Player('player-1', 'de_test')
    const useCase = new ApplyPlayerPositionUpdateUseCase(player, context)

    expect(useCase.execute(message({ playerId: 'player-2' }))).toBeNull()
    expect(useCase.execute(message({ stepId: 'step-2' }))).toBeNull()
    expect(useCase.execute(message({ strategyId: 'strategy-2' }))).toBeNull()
    expect(player.position).toBeNull()
  })
})
