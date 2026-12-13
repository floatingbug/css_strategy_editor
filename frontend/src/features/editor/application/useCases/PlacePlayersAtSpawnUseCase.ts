import type { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'

/**
 * Platziert alle Spieler ohne Position auf den Spawn-Punkten der Karte.
 * Bereits gesetzte Positionen bleiben unverändert; bei mehr Spielern als
 * Spawn-Punkten werden die Punkte der Reihe nach wiederverwendet.
 */
export class PlacePlayersAtSpawnUseCase {
  execute(players: readonly Player[], spawnPoints: readonly Position[]): void {
    if (spawnPoints.length === 0) {
      return
    }

    let slot = 0

    for (const player of players) {
      if (player.position) {
        continue
      }

      const spawnPoint = spawnPoints[slot % spawnPoints.length]

      if (!spawnPoint) {
        continue
      }

      player.moveTo(new Position(spawnPoint.x, spawnPoint.y))
      slot += 1
    }
  }
}
