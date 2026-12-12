import { Container, Graphics, Point } from 'pixi.js'
import type { DestroyOptions, FederatedPointerEvent } from 'pixi.js'

import type { PlayerController } from '../../../interface-adapters/controllers/PlayerController'
import type { Position } from '../../../domain/valueObjects/Position'
import type { MapViewport } from '../MapViewport'

const OUTER_COLOR = 0x0b1220
const PLAYER_COLOR = 0xf59e0b
const RADIUS = 10

/**
 * Draggbarer Spieler-Marker. Der Container hält den PlayerController und
 * übersetzt die Pixi-Events in Vorschau-, Commit- und Darstellungsaufrufe.
 */
export class PlayerContainer extends Container {
  private readonly marker = new Graphics()
  private viewport: MapViewport | null = null
  private dragging = false
  private lastTarget: Point | null = null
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

    const position = this.playerController.previewMove(point, this.viewport)

    this.applyNormalized(position)
    this.playerController.commitMove(point, this.viewport)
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

  /**
   * Setzt den Marker auf die vom Server gelieferte Position. `null` blendet
   * ihn aus, etwa wenn noch keine verbindliche Position existiert.
   */
  showPosition(position: Position | null): void {
    if (!this.viewport || !position) {
      this.visible = false
      return
    }

    this.applyNormalized(position)
  }

  private applyNormalized(position: Position): void {
    if (!this.viewport) {
      return
    }

    const screen = this.viewport.normalizedToScreen(position)

    this.applyPosition(new Point(screen.x, screen.y))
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
    this.lastTarget = null
  }

  private readonly onPointerMove = (event: FederatedPointerEvent): void => {
    if (!this.dragging || !this.viewport) {
      return
    }

    const localPointer = this.toParentLocal(event)
    const target = new Point(localPointer.x + this.dragOffset.x, localPointer.y + this.dragOffset.y)

    this.lastTarget = target
    this.applyNormalized(this.playerController.previewMove(target, this.viewport))
  }

  private readonly onPointerUp = (): void => {
    if (this.dragging && this.lastTarget && this.viewport) {
      this.playerController.commitMove(this.lastTarget, this.viewport)
    }

    this.dragging = false
    this.lastTarget = null
    this.cursor = 'pointer'
  }
}
