import type { MultiPolygon } from '../valueObjects/Polygon.js';

/**
 * Äußere Begrenzung einer Karte im normalisierten Koordinatensystem.
 */
export interface MapSilhouette {
    readonly polygons: MultiPolygon;
}
