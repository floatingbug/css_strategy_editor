import dust2Image from '../../assets/maps/de_dust2/de_dust2-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { Position } from '../../domain/valueObjects/Position'

export const dust2: MapDefinition = {
  id: 'de_dust2',
  name: 'Dust II',
  imagePath: dust2Image,
  width: 2048,
  height: 2048,
  spawnPoints: {
    T: [
      new Position(0.163, 0.865),
      new Position(0.317, 0.865),
      new Position(0.499, 0.865),
      new Position(0.233, 0.879),
      new Position(0.639, 0.879),
      new Position(0.569, 0.893),
      new Position(0.401, 0.907),
      new Position(0.177, 0.949),
      new Position(0.275, 0.949),
      new Position(0.527, 0.963),
    ],
    CT: [
      new Position(0.656, 0.158),
      new Position(0.586, 0.172),
      new Position(0.628, 0.172),
      new Position(0.642, 0.2),
      new Position(0.558, 0.214),
      new Position(0.6, 0.214),
      new Position(0.502, 0.256),
      new Position(0.558, 0.256),
      new Position(0.614, 0.256),
      new Position(0.656, 0.256),
    ],
  },
}
