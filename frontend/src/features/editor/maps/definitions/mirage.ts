import mirageImage from '../../assets/maps/de_mirage/de_mirage-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { mirageAreas, mirageSilhouette } from '../generated/mirageAreas'

export const mirage: MapDefinition = {
  id: 'de_mirage',
  name: 'Mirage',
  imagePath: mirageImage,
  width: 2048,
  height: 2048,
  silhouette: mirageSilhouette,
  areas: mirageAreas,
}
