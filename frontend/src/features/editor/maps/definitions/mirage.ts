import mirageImage from '../../assets/maps/de_mirage/de_mirage-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { Position } from '../../domain/valueObjects/Position'

export const mirage: MapDefinition = {
  id: 'de_mirage',
  name: 'Mirage',
  imagePath: mirageImage,
  width: 2048,
  height: 2048,
  spawnPoints: {
    T: [
      new Position(0.854, 0.241),
      new Position(0.882, 0.283),
      new Position(0.854, 0.325),
      new Position(0.896, 0.339),
      new Position(0.882, 0.395),
      new Position(0.854, 0.437),
      new Position(0.896, 0.437),
      new Position(0.868, 0.479),
      new Position(0.882, 0.521),
      new Position(0.896, 0.563),
    ],
    CT: [
      new Position(0.313, 0.49),
      new Position(0.313, 0.546),
      new Position(0.369, 0.574),
      new Position(0.313, 0.602),
      new Position(0.383, 0.63),
      new Position(0.341, 0.672),
      new Position(0.243, 0.714),
      new Position(0.397, 0.728),
      new Position(0.313, 0.77),
      new Position(0.411, 0.798),
    ],
  },
}
