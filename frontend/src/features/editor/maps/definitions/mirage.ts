import mirageImage from '../../assets/maps/de_mirage/de_mirage-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { mirageAreas } from '../generated/mirageAreas'

export const mirage: MapDefinition = {
  id: 'de_mirage',
  name: 'Mirage',
  imagePath: mirageImage,
  width: 2048,
  height: 2048,
  // Lokal generierte Callout-Areale; siehe maps/README.md.
  areas: mirageAreas,
}
