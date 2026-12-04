import type { MapArea } from '../entities/MapArea'

export interface MapDefinition {
  id: string
  name: string
  imagePath: string
  width: number
  height: number
  areas: readonly MapArea[]
}
