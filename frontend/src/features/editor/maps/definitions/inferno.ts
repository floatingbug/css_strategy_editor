import infernoImage from '../../assets/maps/de_inferno/de_inferno-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'

export const inferno: MapDefinition = {
  id: 'de_inferno',
  name: 'Inferno',
  imagePath: infernoImage,
  width: 2048,
  height: 2048,
  // Bestätigte Callout-Polygone stehen noch aus; keine erfundenen Bereiche.
  areas: [],
}
