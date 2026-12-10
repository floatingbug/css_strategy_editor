import { Container, Graphics } from 'pixi.js'
import type { DestroyOptions } from 'pixi.js'

import type { Position } from '../../domain/valueObjects/Position'
import type { MapViewport } from '../pixi/MapViewport'

const OUTER_COLOR = 0x0b1220
const PLAYER_COLOR = 0xf59e0b
const MIN_RADIUS = 5
const MAX_RADIUS = 10
const RADIUS_RATIO = 0.01

/**
 * Container für den einzelnen Spieler-Marker. Die Projektion erfolgt
 * ausschließlich über den MapViewport des EditorStage.
 */
export class PlayerContainer extends Container {
  private readonly marker = new Graphics()
  private playerPosition: Position | null = null

  constructor() {
    super()

    this.marker.visible = false
    this.addChild(this.marker)
  }

  render(position: Position | null, viewport: MapViewport): void {
    this.playerPosition = position
    this.layout(viewport)
  }

  layout(viewport: MapViewport): void {
    this.marker.clear()

    if (!this.playerPosition) {
      this.marker.visible = false
      return
    }

    const screen = viewport.normalizedToScreen(this.playerPosition)
    const radius = Math.max(MIN_RADIUS, Math.min(MAX_RADIUS, viewport.displayWidth * RADIUS_RATIO))

    this.marker.visible = true
    this.marker.circle(screen.x, screen.y, radius + 2).fill({ color: OUTER_COLOR, alpha: 0.85 })
    this.marker
      .circle(screen.x, screen.y, radius)
      .fill({ color: PLAYER_COLOR, alpha: 1 })
      .stroke({ width: 1.5, color: OUTER_COLOR, alpha: 0.9 })
  }

  override destroy(options?: DestroyOptions): void {
    this.marker.destroy()
    super.destroy(options)
  }
}
