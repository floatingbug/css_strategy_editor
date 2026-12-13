import type { Position } from '../valueObjects/Position'

export interface MapSpawnPoints {
  readonly T: readonly Position[]
  readonly CT: readonly Position[]
}

export interface MapDefinition {
  id: string
  name: string
  imagePath: string
  width: number
  height: number
  readonly spawnPoints: MapSpawnPoints
}
