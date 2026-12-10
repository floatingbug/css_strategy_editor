import type { MapArea } from '../../domain/entities/MapArea'
import type { Player } from '../../domain/entities/Player'
import type { MapAreaService } from '../../domain/services/MapAreaService'
import type { MapRepository } from '../ports/MapRepository'

export class FindPlayerMapAreaUseCase {
  constructor(
    private readonly mapRepository: MapRepository,
    private readonly mapAreaService: MapAreaService,
  ) {}

  execute(player: Player): MapArea | null {
    if (!player.position) {
      return null
    }

    const map = this.mapRepository.getById(player.mapId)

    if (!map) {
      return null
    }

    return this.mapAreaService.findAreaAtPosition(player.position, map)
  }
}
