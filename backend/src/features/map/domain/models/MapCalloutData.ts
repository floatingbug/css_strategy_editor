import type { MapArea } from '../entities/mapArea/MapArea.js';
import type { MapSilhouette } from './MapSilhouette.js';

/**
 * Callout-Geometrie einer Karte. Enthält nur die serverseitig benötigten
 * Daten, nicht die Bildpfade des Clients.
 */
export interface MapCalloutData {
    readonly mapId: string;
    readonly silhouette: MapSilhouette;
    readonly areas: readonly MapArea[];
}
