export interface GridLines {
  vertical: number[]
  horizontal: number[]
}

/**
 * Berechnet die Linienpositionen eines Rasters. Reine Geometrie ohne Pixi,
 * damit sie unabhängig von der Rendering-Bibliothek getestet werden kann.
 */
export function getGridLines(width: number, height: number, spacing: number): GridLines {
  const vertical: number[] = []
  const horizontal: number[] = []

  if (spacing <= 0) {
    return { vertical, horizontal }
  }

  for (let x = spacing; x < width; x += spacing) {
    vertical.push(x)
  }

  for (let y = spacing; y < height; y += spacing) {
    horizontal.push(y)
  }

  return { vertical, horizontal }
}
