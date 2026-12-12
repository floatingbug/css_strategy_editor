import type { MapArea } from '../entities/mapArea/MapArea.js';
import type { MapCalloutData } from '../models/MapCalloutData.js';
import type { MapSilhouette } from '../models/MapSilhouette.js';
import type { Polygon } from '../valueObjects/Polygon.js';
import type { Position } from '../valueObjects/Position.js';

const EPSILON = 1e-9;

/**
 * Ermittelt, in welchem benannten Kartenbereich eine normalisierte Position
 * liegt. Bei überschneidenden Bereichen gewinnt der erste Eintrag in
 * `map.areas`.
 */
export class MapAreaService {
    findAreaAtPosition(position: Position, map: MapCalloutData): MapArea | null {
        if (!this.isInsideSilhouette(position, map.silhouette)) {
            return null;
        }

        for (const area of map.areas) {
            if (this.isInsideArea(position, area)) {
                return area;
            }
        }

        return null;
    }

    isInsideSilhouette(position: Position, silhouette: MapSilhouette): boolean {
        return silhouette.polygons.some((polygon) => this.isInsidePolygonWithHoles(position, polygon));
    }

    private isInsideArea(position: Position, area: MapArea): boolean {
        return area.polygons.some((polygon) => this.isInsidePolygonWithHoles(position, polygon));
    }

    private isInsidePolygonWithHoles(position: Position, polygon: Polygon): boolean {
        if (!this.isInsidePolygon(position, polygon.exterior)) {
            return false;
        }

        return !polygon.holes.some((hole) => this.isInsidePolygon(position, hole));
    }

    private isInsidePolygon(position: Position, polygon: readonly Position[]): boolean {
        if (polygon.length < 3) {
            return false;
        }

        if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) {
            return false;
        }

        if (polygon.some((point) => !Number.isFinite(point.x) || !Number.isFinite(point.y))) {
            return false;
        }

        let inside = false;

        for (
            let index = 0, previousIndex = polygon.length - 1;
            index < polygon.length;
            previousIndex = index++
        ) {
            const current = polygon[index]!;
            const previous = polygon[previousIndex]!;

            // Punkte genau auf einer Kante gelten als innerhalb des Bereichs.
            if (this.isPointOnSegment(position, previous, current)) {
                return true;
            }

            const crossesRay =
                current.y > position.y !== previous.y > position.y
                && position.x
                    < ((previous.x - current.x) * (position.y - current.y))
                        / (previous.y - current.y)
                        + current.x;

            if (crossesRay) {
                inside = !inside;
            }
        }

        return inside;
    }

    private isPointOnSegment(point: Position, start: Position, end: Position): boolean {
        const lengthX = end.x - start.x;
        const lengthY = end.y - start.y;
        const lengthSquared = lengthX ** 2 + lengthY ** 2;

        if (lengthSquared <= EPSILON) {
            return Math.abs(point.x - start.x) <= EPSILON
                && Math.abs(point.y - start.y) <= EPSILON;
        }

        const cross = (point.y - start.y) * lengthX - (point.x - start.x) * lengthY;

        if (Math.abs(cross) > EPSILON) {
            return false;
        }

        const dot = (point.x - start.x) * lengthX + (point.y - start.y) * lengthY;

        return dot >= 0 && dot <= lengthSquared + EPSILON;
    }
}
