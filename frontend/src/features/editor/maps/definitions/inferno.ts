import infernoImage from '../../assets/maps/de_inferno/de_inferno-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { Position } from '../../domain/valueObjects/Position'

export const inferno: MapDefinition = {
  id: 'de_inferno',
  name: 'Inferno',
  imagePath: infernoImage,
  width: 2048,
  height: 2048,
  spawnPoints: {
    T: [
      new Position(0.095, 0.63),
      new Position(0.123, 0.644),
      new Position(0.095, 0.658),
      new Position(0.123, 0.672),
      new Position(0.095, 0.686),
      new Position(0.109, 0.714),
      new Position(0.123, 0.742),
      new Position(0.095, 0.756),
      new Position(0.123, 0.77),
      new Position(0.123, 0.798),
    ],
    CT: [
      new Position(0.752, 0.196),
      new Position(0.864, 0.21),
      new Position(0.752, 0.28),
      new Position(0.906, 0.294),
      new Position(0.822, 0.322),
      new Position(0.752, 0.35),
      new Position(0.878, 0.364),
      new Position(0.822, 0.406),
      new Position(0.752, 0.434),
      new Position(0.892, 0.434),
    ],
  },
}
