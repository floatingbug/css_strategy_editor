/**
 * Normalisierte Kartenkoordinate: x und y liegen zwischen 0 und 1.
 * x = 0 ist der linke, x = 1 der rechte Kartenrand.
 * y = 0 ist der obere, y = 1 der untere Kartenrand.
 */
export class Position {
    constructor(
        readonly x: number,
        readonly y: number,
    ) {}
}
