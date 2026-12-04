import dust2Image from '../../assets/maps/de_dust2/de_dust2-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'

export const dust2: MapDefinition = {
  id: 'de_dust2',
  name: 'Dust II',
  imagePath: dust2Image,
  width: 2048,
  height: 2048,
  // Bestätigte Callout-Polygone stehen noch aus; keine erfundenen Bereiche.
  areas: [],
}
