import { describe, expect, it } from 'vitest'

import { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import { PlacePlayersAtSpawnUseCase } from './PlacePlayersAtSpawnUseCase'

const spawns = [new Position(0.1, 0.2), new Position(0.3, 0.4)]

describe('PlacePlayersAtSpawnUseCase', () => {
  const useCase = new PlacePlayersAtSpawnUseCase()

  it('platziert nur Spieler ohne Position auf den Spawn-Punkten', () => {
    const placed = new Player('player-1', 'Entry', 'de_mirage', new Position(0.9, 0.9))
    const unplaced = new Player('player-2', 'Support', 'de_mirage')

    useCase.execute([placed, unplaced], spawns)

    expect(placed.position?.x).toBeCloseTo(0.9)
    expect(placed.position?.y).toBeCloseTo(0.9)
    expect(unplaced.position?.x).toBeCloseTo(0.1)
    expect(unplaced.position?.y).toBeCloseTo(0.2)
  })

  it('vergibt die Spawn-Punkte in Reihenfolge und wiederverwendet sie zyklisch', () => {
    const players = [
      new Player('player-1', 'Entry', 'de_mirage'),
      new Player('player-2', 'Support', 'de_mirage'),
      new Player('player-3', 'Anchor', 'de_mirage'),
    ]

    useCase.execute(players, spawns)

    expect(players[0]?.position?.x).toBeCloseTo(0.1)
    expect(players[1]?.position?.x).toBeCloseTo(0.3)
    expect(players[2]?.position?.x).toBeCloseTo(0.1)
    expect(players[0]?.position).not.toBe(spawns[0])
  })

  it('lässt Spieler ohne Spawn-Punkte unverändert', () => {
    const player = new Player('player-1', 'Entry', 'de_mirage')

    useCase.execute([player], [])

    expect(player.position).toBeNull()
  })
})
