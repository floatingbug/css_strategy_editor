import type { MapDefinition } from '../../domain/models/MapDefinition'

export interface MapRepository {
  getById(mapId: string): MapDefinition | null
}
