import { describe, expect, it } from 'vitest'

import { Player } from '../../domain/entities/player/Player'
import { UpdatePlayerPositionUseCase } from './UpdatePlayerPositionUseCase'

describe('UpdatePlayerPositionUseCase', () => {
  it('verschiebt den Spieler auf die normalisierte Position', () => {
    const player = new Player('player-1', 'de_test')
    const useCase = new UpdatePlayerPositionUseCase(player)

    const result = useCase.execute({ x: 0.2, y: 0.3 })

    expect(result).toBe(player)
    expect(player.position?.x).toBeCloseTo(0.2)
    expect(player.position?.y).toBeCloseTo(0.3)
  })

  it('überschreibt eine bestehende Position', () => {
    const player = new Player('player-1', 'de_test')
    const useCase = new UpdatePlayerPositionUseCase(player)

    useCase.execute({ x: 0.2, y: 0.3 })
    useCase.execute({ x: 0.7, y: 0.8 })

    expect(player.position?.x).toBeCloseTo(0.7)
    expect(player.position?.y).toBeCloseTo(0.8)
  })
})
