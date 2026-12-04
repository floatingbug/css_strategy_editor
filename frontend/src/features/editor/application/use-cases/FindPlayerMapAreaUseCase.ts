import type { MapArea } from '../../domain/entities/MapArea'
import type { Player } from '../../domain/entities/Player'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import type { MapRepository } from '../ports/MapRepository'

export class FindPlayerMapAreaUseCase {
  constructor(
    private readonly maps: MapRepository,
    private readonly mapAreaService: MapAreaService,
  ) {}

  execute(player: Player): MapArea | null {
    const map = this.maps.getById(player.mapId)

    if (!map) {
      return null
    }

    return this.mapAreaService.findAreaAtPosition(player.position, map)
  }
}
