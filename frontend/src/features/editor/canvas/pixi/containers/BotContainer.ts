import { Container, Graphics, Point, Text } from 'pixi.js'
import type { DestroyOptions, FederatedPointerEvent } from 'pixi.js'

import type { BotController } from '../../../interface-adapters/controllers/BotController'
import type { Position } from '../../../domain/valueObjects/Position'
import type { MapViewport } from '../MapViewport'

const OUTER_COLOR = 0x0b1220
const BOT_COLOR = 0xef4444
const SIZE = 16
const NAME_FONT_SIZE = 12
const NAME_OFFSET_Y = SIZE / 2 + 8

/**
 * Draggbarer Bot-Marker. Der Container hält den BotController und übersetzt die
 * Pixi-Events in Vorschau-, Commit- und Darstellungsaufrufe.
 */
export class BotContainer extends Container {
  private readonly marker = new Graphics()
  private readonly nameLabel: Text | null
  private viewport: MapViewport | null = null
  private dragging = false
  private lastTarget: Point | null = null
  private readonly dragOffset = new Point()

  constructor(private readonly botController: BotController) {
    super()

    this.drawMarker()
    this.addChild(this.marker)

    const botName = botController.botName.trim()

    if (botName) {
      this.nameLabel = new Text({
        text: botName,
        style: {
          fontFamily: "'Instrument Sans Variable', 'Instrument Sans', sans-serif",
          fontSize: NAME_FONT_SIZE,
          fontWeight: '600',
          fill: 0xffffff,
          stroke: { color: OUTER_COLOR, width: 3 },
        },
      })
      this.nameLabel.anchor.set(0.5, 1)
      this.nameLabel.y = -NAME_OFFSET_Y
      this.nameLabel.eventMode = 'static'
      this.addChild(this.nameLabel)
    } else {
      this.nameLabel = null
    }

    this.eventMode = 'static'
    this.cursor = 'pointer'
    this.visible = false
    this.on('pointerdown', this.onPointerDown)
    this.on('globalpointermove', this.onPointerMove)
    this.on('pointerup', this.onPointerUp)
    this.on('pointerupoutside', this.onPointerUp)
  }

  get botId(): string {
    return this.botController.botId
  }

  get isPlaced(): boolean {
    return this.botController.getPosition() !== null
  }

  placeAt(point: Point): void {
    if (!this.viewport) {
      return
    }

    const position = this.botController.previewMove(point, this.viewport)

    this.applyNormalized(position)
    this.botController.commitMove(point, this.viewport)
  }

  layout(viewport: MapViewport): void {
    this.viewport = viewport

    const position = this.botController.getPosition()

    if (!position) {
      this.visible = false
      return
    }

    this.applyNormalized(position)
  }

  /**
   * Stellt die Position des aktuellen Schritts dar. `null` blendet den Marker
   * aus, solange der Bot in diesem Schritt nicht platziert ist.
   */
  showPosition(position: Position | null): void {
    if (!this.viewport || !position) {
      this.visible = false
      return
    }

    this.applyNormalized(position)
  }

  override destroy(options?: DestroyOptions): void {
    this.off('pointerdown', this.onPointerDown)
    this.off('globalpointermove', this.onPointerMove)
    this.off('pointerup', this.onPointerUp)
    this.off('pointerupoutside', this.onPointerUp)
    this.marker.destroy()
    this.nameLabel?.destroy()
    super.destroy({ children: false })
  }

  private applyNormalized(position: Position): void {
    if (!this.viewport) {
      return
    }

    const screen = this.viewport.normalizedToScreen(position)

    this.applyPosition(new Point(screen.x, screen.y))
  }

  private drawMarker(): void {
    this.marker.clear()
    this.marker.rect(-SIZE / 2 - 2, -SIZE / 2 - 2, SIZE + 4, SIZE + 4).fill({
      color: OUTER_COLOR,
      alpha: 0.85,
    })
    this.marker
      .rect(-SIZE / 2, -SIZE / 2, SIZE, SIZE)
      .fill({ color: BOT_COLOR, alpha: 1 })
      .stroke({ width: 1.5, color: OUTER_COLOR, alpha: 0.9 })
  }

  private applyPosition(point: Point): void {
    this.position.set(point.x, point.y)
    this.visible = true
  }

  private toParentLocal(event: FederatedPointerEvent): Point {
    return this.parent ? this.parent.toLocal(event.global) : event.global.clone()
  }

  private readonly onPointerDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0 || event.ctrlKey || !this.viewport) {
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
    this.applyNormalized(this.botController.previewMove(target, this.viewport))
  }

  private readonly onPointerUp = (): void => {
    if (this.dragging && this.lastTarget && this.viewport) {
      this.botController.commitMove(this.lastTarget, this.viewport)
    }

    this.dragging = false
    this.lastTarget = null
    this.cursor = 'pointer'
  }
}
