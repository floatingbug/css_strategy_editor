import type { MapArea } from '../entities/mapArea/MapArea.js';
import type { Position } from '../valueObjects/Position.js';

function pointToSegmentDistance(point: Position, start: Position, end: Position): number {
    const lengthX = end.x - start.x;
    const lengthY = end.y - start.y;
    const lengthSquared = lengthX ** 2 + lengthY ** 2;

    if (lengthSquared === 0) {
        return Math.hypot(point.x - start.x, point.y - start.y);
    }

    const projection = ((point.x - start.x) * lengthX + (point.y - start.y) * lengthY)
        / lengthSquared;
    const t = Math.max(0, Math.min(1, projection));
    const nearestX = start.x + t * lengthX;
    const nearestY = start.y + t * lengthY;

    return Math.hypot(point.x - nearestX, point.y - nearestY);
}

/**
 * Berechnet den Abstand einer Position zu den Polygonkanten eines Callouts.
 * Dient der Auswahl des nächstgelegenen Callouts, nicht der exakten
 * Point-in-Polygon-Erkennung.
 */
export class MapAreaDistanceService {
    distanceToArea(position: Position, area: MapArea): number {
        let minimum = Number.POSITIVE_INFINITY;

        for (const polygon of area.polygons) {
            for (const ring of [polygon.exterior, ...polygon.holes]) {
                for (let index = 0; index < ring.length; index += 1) {
                    const current = ring[index]!;
                    const next = ring[(index + 1) % ring.length]!;

                    minimum = Math.min(minimum, pointToSegmentDistance(position, current, next));
                }
            }
        }

        return minimum;
    }
}
