import type { MapDefinition } from '../domain/models/MapDefinition'
import { dust2 } from './definitions/dust2'
import { inferno } from './definitions/inferno'
import { mirage } from './definitions/mirage'

const DEFINITIONS: readonly MapDefinition[] = [mirage, dust2, inferno]

export class MapLoader {
  private readonly definitions = new Map(DEFINITIONS.map((map) => [map.id, map]))

  load(mapId: string): MapDefinition | null {
    return this.definitions.get(mapId) ?? null
  }
}
