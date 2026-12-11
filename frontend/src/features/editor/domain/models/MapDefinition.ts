import type { MapArea } from '../entities/mapArea/MapArea'
import type { MapSilhouette } from './MapSilhouette'

export interface MapDefinition {
  id: string
  name: string
  imagePath: string
  width: number
  height: number
  silhouette: MapSilhouette
  areas: readonly MapArea[]
}
