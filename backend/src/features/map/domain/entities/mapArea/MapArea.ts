import type { Polygon } from '../../valueObjects/Polygon.js';

/**
 * Benannter Bereich einer Map. Ein Callout kann aus einem oder mehreren
 * konkaven Polygonen mit optionalen inneren Löchern bestehen.
 */
export class MapArea {
    constructor(
        readonly id: string,
        readonly name: string,
        readonly polygons: readonly Polygon[],
    ) {}
}
