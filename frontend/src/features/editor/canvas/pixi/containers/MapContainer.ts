import { Assets, Container, Sprite } from 'pixi.js'
import type { DestroyOptions, FederatedPointerEvent, Rectangle } from 'pixi.js'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import { MapViewport } from '../MapViewport'
import type { MapViewportPoint } from '../MapViewport'
import type { BotsContainer } from './BotsContainer'
import type { PlayersContainer } from './PlayersContainer'

const WHEEL_ZOOM_SENSITIVITY = 0.0015

/**
 * Hauptbühne einer Map. Sie lädt das Radar und hält den Players- und den
 * Bots-Container. Beide werden vom Editor hereingereicht.
 */
export abstract class MapContainer extends Container {
  readonly definition: MapDefinition
  readonly ready: Promise<void>
  private readonly radar = new Sprite()
  private mapViewport: MapViewport
  private panLastPoint: MapViewportPoint | null = null
  private textureLoaded = false
  private disposed = false

  protected constructor(
    definition: MapDefinition,
    private readonly screen: Rectangle,
    private readonly playersContainer: PlayersContainer,
    private readonly botsContainer: BotsContainer,
  ) {
    super()

    this.definition = definition
    this.mapViewport = new MapViewport(
      screen.width,
      screen.height,
      definition.width,
      definition.height,
    )

    this.addChild(this.radar, this.playersContainer, this.botsContainer)
    this.hitArea = screen
    this.eventMode = 'static'
    this.on('pointerdown', this.onPointerDown)
    this.on('globalpointermove', this.onPointerMove)
    this.on('pointerup', this.onPointerUp)
    this.on('pointerupoutside', this.onPointerUp)
    this.on('pointercancel', this.onPointerUp)

    this.playersContainer.layout(this.mapViewport)
    this.botsContainer.layout(this.mapViewport)
    this.ready = this.loadRadar()
  }

  resize(): void {
    if (this.disposed) {
      return
    }

    this.mapViewport = this.mapViewport.withScreenSize(this.screen.width, this.screen.height)
    this.relayout()
  }

  /**
   * Zoomt die Map um den angegebenen Bildschirmpunkt. Ein negatives deltaY
   * (Mausrad nach oben) zoomt hinein, ein positives hinaus.
   */
  zoomAt(point: MapViewportPoint, deltaY: number): void {
    if (this.disposed || !Number.isFinite(deltaY) || deltaY === 0) {
      return
    }

    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      return
    }

    const nextViewport = this.mapViewport.zoomAt(point, Math.exp(-deltaY * WHEEL_ZOOM_SENSITIVITY))

    if (nextViewport === this.mapViewport) {
      return
    }

    this.mapViewport = nextViewport
    this.relayout()
  }

  override destroy(options?: DestroyOptions): void {
    if (this.disposed) {
      return
    }

    this.disposed = true
    this.panLastPoint = null
    this.off('pointerdown', this.onPointerDown)
    this.off('globalpointermove', this.onPointerMove)
    this.off('pointerup', this.onPointerUp)
    this.off('pointerupoutside', this.onPointerUp)
    this.off('pointercancel', this.onPointerUp)
    this.playersContainer.destroy()
    this.botsContainer.destroy()
    this.radar.destroy()
    this.unloadTexture()
    super.destroy({ children: false })
  }

  private relayout(): void {
    this.radar.position.set(this.mapViewport.offsetX, this.mapViewport.offsetY)
    this.radar.setSize(this.mapViewport.displayWidth, this.mapViewport.displayHeight)
    this.playersContainer.layout(this.mapViewport)
    this.botsContainer.layout(this.mapViewport)
  }

  private readonly onPointerDown = (event: FederatedPointerEvent): void => {
    if (this.startPan(event)) {
      return
    }

    if (event.button !== 0) {
      return
    }

    if (this.playersContainer.hasUnplacedPlayer) {
      event.stopPropagation()
      this.playersContainer.placeAt(event.global)
      return
    }

    if (this.botsContainer.hasUnplacedBot) {
      event.stopPropagation()
      this.botsContainer.placeAt(event.global)
    }
  }

  private startPan(event: FederatedPointerEvent): boolean {
    if (this.mapViewport.zoom <= 1) {
      return false
    }

    const isCtrlLeft = event.button === 0 && Boolean(event.ctrlKey)
    const isMiddle = event.button === 1

    if (!isCtrlLeft && !isMiddle) {
      return false
    }

    event.stopPropagation()
    event.preventDefault()
    this.panLastPoint = { x: event.global.x, y: event.global.y }

    return true
  }

  private readonly onPointerMove = (event: FederatedPointerEvent): void => {
    if (!this.panLastPoint || this.disposed) {
      return
    }

    const deltaX = event.global.x - this.panLastPoint.x
    const deltaY = event.global.y - this.panLastPoint.y

    this.panLastPoint = { x: event.global.x, y: event.global.y }

    if (deltaX === 0 && deltaY === 0) {
      return
    }

    const nextViewport = this.mapViewport.panBy(deltaX, deltaY)

    if (nextViewport === this.mapViewport) {
      return
    }

    this.mapViewport = nextViewport
    this.relayout()
  }

  private readonly onPointerUp = (): void => {
    this.panLastPoint = null
  }

  private async loadRadar(): Promise<void> {
    const texture = await Assets.load(this.definition.imagePath)

    this.textureLoaded = true

    if (this.disposed) {
      this.unloadTexture()
      return
    }

    this.radar.texture = texture
    this.relayout()
  }

  private unloadTexture(): void {
    if (!this.textureLoaded) {
      return
    }

    this.textureLoaded = false
    void Assets.unload(this.definition.imagePath).catch(() => undefined)
  }
}
