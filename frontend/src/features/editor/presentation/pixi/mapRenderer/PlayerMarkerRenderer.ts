import { Graphics } from 'pixi.js'

import type { Position } from '../../../domain/value-objects/Position'
import type { MapViewport } from './MapViewport'

const OUTER_COLOR = 0x0b1220
const PLAYER_COLOR = 0xf59e0b
const MIN_RADIUS = 5
const MAX_RADIUS = 10
const RADIUS_RATIO = 0.01

/**
 * Rendert den einzelnen Spieler-Marker. Die Projektion erfolgt ausschließlich
 * über den MapViewport des MapRenderer.
 */
export class PlayerMarkerRenderer {
  readonly displayObject = new Graphics()

  render(position: Position | null, viewport: MapViewport): void {
    this.displayObject.clear()

    if (!position) {
      this.displayObject.visible = false
      return
    }

    const screen = viewport.normalizedToScreen(position)
    const radius = Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, viewport.displayWidth * RADIUS_RATIO))

    this.displayObject.visible = true
    this.displayObject
      .circle(screen.x, screen.y, radius + 2)
      .fill({ color: OUTER_COLOR, alpha: 0.85 })
    this.displayObject
      .circle(screen.x, screen.y, radius)
      .fill({ color: PLAYER_COLOR, alpha: 1 })
      .stroke({ width: 1.5, color: OUTER_COLOR, alpha: 0.9 })
  }

  destroy(): void {
    this.displayObject.destroy()
  }
}
