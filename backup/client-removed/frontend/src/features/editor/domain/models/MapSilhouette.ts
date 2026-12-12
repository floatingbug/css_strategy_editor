import type { MultiPolygon } from '../valueObjects/Polygon'

/**
 * Äußere Begrenzung einer Karte im normalisierten Koordinatensystem.
 * Die Silhouette ist unabhängig von PixiJS, Vue und konkreten Bildformaten.
 */
export interface MapSilhouette {
  readonly polygons: MultiPolygon
}
