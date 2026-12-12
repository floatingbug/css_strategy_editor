import type { MapDefinition } from '../../domain/models/MapDefinition'
import { dust2 } from './dust2'
import { inferno } from './inferno'
import { mirage } from './mirage'

export const mapDefinitions = {
  de_mirage: mirage,
  de_dust2: dust2,
  de_inferno: inferno,
} satisfies Record<string, MapDefinition>

export const DEFAULT_MAP_ID = 'de_mirage'

export type SupportedMapId = keyof typeof mapDefinitions

export function getMapDefinition(mapId: string): MapDefinition | null {
  return mapDefinitions[mapId as SupportedMapId] ?? null
}
