import { Graphics } from 'pixi.js'

import { GRID_COLOR, GRID_SPACING } from './constants'
import { getGridLines } from './gridLines'

/**
 * Zeichnet das Raster der Kartenfläche und besitzt dafür ein eigenes Graphics.
 */
export class GridRenderer {
  readonly displayObject = new Graphics()

  render(width: number, height: number): void {
    const { vertical, horizontal } = getGridLines(width, height, GRID_SPACING)

    this.displayObject.clear()

    for (const x of vertical) {
      this.displayObject.moveTo(x, 0).lineTo(x, height)
    }

    for (const y of horizontal) {
      this.displayObject.moveTo(0, y).lineTo(width, y)
    }

    this.displayObject.stroke({ width: 1, color: GRID_COLOR, alpha: 0.8 })
  }

  destroy(): void {
    this.displayObject.destroy()
  }
}
