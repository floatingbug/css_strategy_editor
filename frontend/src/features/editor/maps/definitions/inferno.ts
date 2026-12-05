import infernoImage from '../../assets/maps/de_inferno/de_inferno-2048.png'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { infernoAreas, infernoSilhouette } from '../generated/infernoAreas'

export const inferno: MapDefinition = {
  id: 'de_inferno',
  name: 'Inferno',
  imagePath: infernoImage,
  width: 2048,
  height: 2048,
  silhouette: infernoSilhouette,
  areas: infernoAreas,
}
