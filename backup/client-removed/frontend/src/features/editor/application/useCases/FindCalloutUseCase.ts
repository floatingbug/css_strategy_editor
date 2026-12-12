import type { MapArea } from '../../domain/entities/mapArea/MapArea'
import type { Player } from '../../domain/entities/player/Player'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import type { MapAreaDistanceService } from '../../domain/services/MapAreaDistanceService'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import type { Position } from '../../domain/valueObjects/Position'

export interface CalloutResult {
  readonly area: MapArea | null
  readonly matchType: 'exact' | 'nearest'
}

/**
 * Ermittelt den Callout einer Spielerposition. Liegt die Position in keinem
 * Polygon, wird der nächstgelegene Callout als Fallback verwendet.
 */
export class FindCalloutUseCase {
  constructor(
    private readonly map: MapDefinition,
    private readonly mapAreaService: MapAreaService,
    private readonly distanceService: MapAreaDistanceService,
  ) {}

  execute(player: Player): CalloutResult {
    if (!player.position) {
      return { area: null, matchType: 'exact' }
    }

    const exactArea = this.mapAreaService.findAreaAtPosition(player.position, this.map)

    if (exactArea) {
      return { area: exactArea, matchType: 'exact' }
    }

    const nearestArea = this.findNearest(player.position)

    return {
      area: nearestArea,
      matchType: nearestArea ? 'nearest' : 'exact',
    }
  }

  private findNearest(position: Position): MapArea | null {
    if (!this.mapAreaService.isInsideSilhouette(position, this.map.silhouette)) {
      return null
    }

    let nearest: MapArea | null = null
    let nearestDistance = Number.POSITIVE_INFINITY

    for (const area of this.map.areas) {
      const distance = this.distanceService.distanceToArea(position, area)

      if (distance < nearestDistance) {
        nearestDistance = distance
        nearest = area
      }
    }

    return nearest
  }
}
