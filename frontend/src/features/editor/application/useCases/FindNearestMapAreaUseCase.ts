import type { MapArea } from '../../domain/entities/MapArea'
import type { Player } from '../../domain/entities/Player'
import type { MapAreaDistanceService } from '../../domain/services/MapAreaDistanceService'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import type { MapRepository } from '../ports/MapRepository'

/**
 * Fallback für Positionen ohne exakten Callout-Treffer. Liefert den Callout
 * mit dem kleinsten Abstand zu seinen Polygonkanten, sofern die Position
 * innerhalb der Kartensilhouette liegt.
 */
export class FindNearestMapAreaUseCase {
  constructor(
    private readonly mapRepository: MapRepository,
    private readonly mapAreaService: MapAreaService,
    private readonly distanceService: MapAreaDistanceService,
  ) {}

  execute(player: Player): MapArea | null {
    if (!player.position) {
      return null
    }

    const map = this.mapRepository.getById(player.mapId)

    if (!map || !this.mapAreaService.isInsideSilhouette(player.position, map.silhouette)) {
      return null
    }

    let nearest: MapArea | null = null
    let nearestDistance = Number.POSITIVE_INFINITY

    for (const area of map.areas) {
      const distance = this.distanceService.distanceToArea(player.position, area)

      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = area
      }
    }

    return nearest
  }
}
