import type { MapRepository } from '../../application/ports/MapRepository'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import type { MapLoader } from '../../maps/MapLoader'

export class MapRepositoryAdapter implements MapRepository {
  constructor(private readonly mapLoader: MapLoader) {}

  getById(mapId: string): MapDefinition | null {
    return this.mapLoader.load(mapId)
  }
}
