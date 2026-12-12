import { getMapCalloutData } from '../data/index.js';
import type { MapArea } from '../domain/entities/mapArea/MapArea.js';
import type { MapCalloutData } from '../domain/models/MapCalloutData.js';
import { MapAreaDistanceService } from '../domain/services/MapAreaDistanceService.js';
import { MapAreaService } from '../domain/services/MapAreaService.js';
import type { Position } from '../domain/valueObjects/Position.js';

export type CalloutMatchType = 'exact' | 'nearest';

export interface CalloutResult {
    readonly area: MapArea;
    readonly matchType: CalloutMatchType;
}

const areaService = new MapAreaService();
const distanceService = new MapAreaDistanceService();

/**
 * Ermittelt den exakten Callout oder, innerhalb der Silhouette, den
 * nächstgelegenen Callout.
 */
export function findCalloutInMap(
    map: MapCalloutData,
    position: Position
): CalloutResult | null {
    const exactArea = areaService.findAreaAtPosition(position, map);

    if (exactArea) {
        return { area: exactArea, matchType: 'exact' };
    }

    if (!areaService.isInsideSilhouette(position, map.silhouette)) {
        return null;
    }

    let nearest: MapArea | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const area of map.areas) {
        const distance = distanceService.distanceToArea(position, area);

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearest = area;
        }
    }

    return nearest ? { area: nearest, matchType: 'nearest' } : null;
}

export function findCallout(
    mapId: string,
    position: Position
): CalloutResult | null {
    const map = getMapCalloutData(mapId);

    return map ? findCalloutInMap(map, position) : null;
}
