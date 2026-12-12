import type { Position } from './Position.js';

/**
 * Ein konkaves Polygon mit optionalem Außenring und inneren Löchern.
 * Alle Koordinaten sind normalisierte Kartenkoordinaten (0 bis 1).
 */
export interface Polygon {
    readonly exterior: readonly Position[];
    readonly holes: readonly (readonly Position[])[];
}

export type MultiPolygon = readonly Polygon[];
