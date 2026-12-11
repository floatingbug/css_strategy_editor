import { Container, Graphics, Point } from 'pixi.js'
import type { DestroyOptions, FederatedPointerEvent } from 'pixi.js'

import type { PlayerController } from '../../../interface-adapters/controllers/PlayerController'
import type { MapViewport } from '../MapViewport'

const OUTER_COLOR = 0x0b1220
const PLAYER_COLOR = 0xf59e0b
const RADIUS = 10

/**
 * Draggbarer Spieler-Marker. Der Container hält den PlayerController und
 * übersetzt die Pixi-Events in movePlayer-Aufrufe.
 */
export class PlayerContainer extends Container {
  private readonly marker = new Graphics()
  private viewport: MapViewport | null = null
  private dragging = false
  private readonly dragOffset = new Point()

  constructor(private readonly playerController: PlayerController) {
    super()

    this.marker.circle(0, 0, RADIUS + 2).fill({ color: OUTER_COLOR, alpha: 0.85 })
    this.marker
      .circle(0, 0, RADIUS)
      .fill({ color: PLAYER_COLOR, alpha: 1 })
      .stroke({ width: 1.5, color: OUTER_COLOR, alpha: 0.9 })

    this.addChild(this.marker)
    this.eventMode = 'static'
    this.cursor = 'pointer'
    this.visible = false
    this.on('pointerdown', this.onPointerDown)
    this.on('globalpointermove', this.onPointerMove)
    this.on('pointerup', this.onPointerUp)
    this.on('pointerupoutside', this.onPointerUp)
  }

  get isPlaced(): boolean {
    return this.playerController.getPosition() !== null
  }

  placeAt(point: Point): void {
    if (!this.viewport) {
      return
    }

    const next = this.playerController.movePlayer(point, this.viewport)

    if (next) {
      this.applyPosition(next)
    }
  }

  layout(viewport: MapViewport): void {
    this.viewport = viewport

    const position = this.playerController.getPosition()

    if (!position) {
      this.visible = false
      return
    }

    const screen = viewport.normalizedToScreen(position)

    this.position.set(screen.x, screen.y)
    this.visible = true
  }

  override destroy(options?: DestroyOptions): void {
    this.off('pointerdown', this.onPointerDown)
    this.off('globalpointermove', this.onPointerMove)
    this.off('pointerup', this.onPointerUp)
    this.off('pointerupoutside', this.onPointerUp)
    this.marker.destroy()
    super.destroy({ children: false })
  }

  private applyPosition(point: Point): void {
    this.position.set(point.x, point.y)
    this.visible = true
  }

  private toParentLocal(event: FederatedPointerEvent): Point {
    return this.parent ? this.parent.toLocal(event.global) : event.global.clone()
  }

  private readonly onPointerDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0 || !this.viewport) {
      return
    }

    event.stopPropagation()
    this.dragging = true
    this.cursor = 'grabbing'

    const localPointer = this.toParentLocal(event)

    this.dragOffset.set(this.position.x - localPointer.x, this.position.y - localPointer.y)
  }

  private readonly onPointerMove = (event: FederatedPointerEvent): void => {
    if (!this.dragging || !this.viewport) {
      return
    }

    const localPointer = this.toParentLocal(event)
    const target = new Point(localPointer.x + this.dragOffset.x, localPointer.y + this.dragOffset.y)
    const next = this.playerController.movePlayer(target, this.viewport)

    if (next) {
      this.applyPosition(next)
    }
  }

  private readonly onPointerUp = (): void => {
    this.dragging = false
    this.cursor = 'pointer'
  }
}
