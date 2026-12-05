import dust2Image from '../../assets/maps/de_dust2/de_dust2-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { dust2Areas, dust2Silhouette } from '../generated/dust2Areas'

export const dust2: MapDefinition = {
  id: 'de_dust2',
  name: 'Dust II',
  imagePath: dust2Image,
  width: 2048,
  height: 2048,
  silhouette: dust2Silhouette,
  areas: dust2Areas,
}
