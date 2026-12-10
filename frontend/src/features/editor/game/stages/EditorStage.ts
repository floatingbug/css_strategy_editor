import { Container } from 'pixi.js'
import type { DestroyOptions, FederatedPointerEvent } from 'pixi.js'

import type { PlayerCalloutState } from '../../application/models/PlayerCalloutState'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import type { MapController } from '../../interface-adapters/controllers/MapController'
import { CalloutContainer } from '../containers/CalloutContainer'
import { MapContainer } from '../containers/MapContainer'
import { PlayerContainer } from '../containers/PlayerContainer'
import { MapViewport } from '../pixi/MapViewport'
import type { PixiApp } from '../pixi/PixiApp'

/**
 * Bühne der Kartenfläche. Sie komponiert Map-, Callout- und Player-Container,
 * hält die gemeinsame Viewport-Transformation und leitet die rohen
 * Pointer-Ereignisse an den MapController weiter.
 */
export class EditorStage extends Container {
  private readonly mapContainer: MapContainer
  private readonly calloutContainer: CalloutContainer
  private readonly playerContainer = new PlayerContainer()
  private mapViewport: MapViewport
  private mountPromise: Promise<void> | null = null
  private attached = false
  private disposed = false

  constructor(
    private readonly app: PixiApp,
    private readonly map: MapDefinition,
    private readonly mapController: MapController,
  ) {
    super()

    this.mapContainer = new MapContainer(map.imagePath)
    this.calloutContainer = new CalloutContainer(map.areas)
    this.mapViewport = new MapViewport(app.screen.width, app.screen.height, map.width, map.height)

    this.addChild(this.mapContainer, this.calloutContainer, this.playerContainer)
  }

  get viewport(): MapViewport {
    return this.mapViewport
  }

  mount(): Promise<void> {
    if (this.disposed) {
      return Promise.resolve()
    }

    this.mountPromise ??= this.mountContainers()

    return this.mountPromise
  }

  renderPlayerState(state: PlayerCalloutState): void {
    if (this.disposed) {
      return
    }

    this.playerContainer.render(state.player.position, this.mapViewport)
  }

  resize(): void {
    if (this.disposed) {
      return
    }

    const { width, height } = this.app.screen

    this.mapViewport = new MapViewport(width, height, this.map.width, this.map.height)
    this.mapContainer.layout(this.mapViewport)
    this.playerContainer.layout(this.mapViewport)
  }

  override destroy(options?: DestroyOptions): void {
    if (this.disposed) {
      return
    }

    this.disposed = true
    this.detach()
    this.mapContainer.destroy()
    this.calloutContainer.destroy()
    this.playerContainer.destroy()
    super.destroy(options)
  }

  private async mountContainers(): Promise<void> {
    await this.mapContainer.mount()

    if (this.disposed) {
      return
    }

    this.resize()
    this.attach()
  }

  private attach(): void {
    if (this.attached || this.disposed) {
      return
    }

    this.eventMode = 'static'
    this.hitArea = this.app.screen
    this.on('pointerdown', this.onPointerDown)
    this.on('pointermove', this.onPointerMove)
    this.on('pointerup', this.onPointerUp)
    this.on('pointerupoutside', this.onPointerUp)
    this.attached = true
  }

  private detach(): void {
    if (!this.attached) {
      return
    }

    this.off('pointerdown', this.onPointerDown)
    this.off('pointermove', this.onPointerMove)
    this.off('pointerup', this.onPointerUp)
    this.off('pointerupoutside', this.onPointerUp)
    this.mapController.handlePointerUp()
    this.attached = false
  }

  private readonly onPointerDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0) {
      return
    }

    event.stopPropagation()
    this.mapController.handlePointerDown({ x: event.global.x, y: event.global.y }, event.button)
  }

  private readonly onPointerMove = (event: FederatedPointerEvent): void => {
    event.stopPropagation()
    this.mapController.handlePointerMove({ x: event.global.x, y: event.global.y })
  }

  private readonly onPointerUp = (event: FederatedPointerEvent): void => {
    event.stopPropagation()
    this.mapController.handlePointerUp()
  }
}
