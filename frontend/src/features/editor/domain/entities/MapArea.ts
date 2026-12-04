import type { Position } from '../value-objects/Position'

/**
 * Benannter Bereich einer Map. Die Polygonpunkte sind normalisierte
 * Kartenkoordinaten (0 bis 1).
 */
export class MapArea {
  constructor(
    readonly id: string,
    readonly name: string,
    readonly points: readonly Position[],
  ) {}
}
