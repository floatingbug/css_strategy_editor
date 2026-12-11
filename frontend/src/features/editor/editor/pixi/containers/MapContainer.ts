import { Assets, Container, Sprite } from 'pixi.js'
import type { DestroyOptions, FederatedPointerEvent, Rectangle } from 'pixi.js'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import { MapViewport } from '../MapViewport'
import type { CalloutContainer } from './CalloutContainer'
import type { PlayerContainer } from './PlayerContainer'

/**
 * Hauptbühne einer Map. Sie lädt das Radar, hält die Callouts und den
 * Player-Container. Beide Container werden vom Editor hereingereicht.
 */
export abstract class MapContainer extends Container {
  readonly definition: MapDefinition
  readonly ready: Promise<void>
  private readonly radar = new Sprite()
  private mapViewport: MapViewport
  private textureLoaded = false
  private disposed = false

  protected constructor(
    definition: MapDefinition,
    private readonly screen: Rectangle,
    private readonly callouts: CalloutContainer,
    private readonly playerContainer: PlayerContainer,
  ) {
    super()

    this.definition = definition
    this.mapViewport = new MapViewport(
      screen.width,
      screen.height,
      definition.width,
      definition.height,
    )

    this.addChild(this.radar, this.callouts, this.playerContainer)
    this.hitArea = screen
    this.eventMode = 'static'
    this.on('pointerdown', this.onPointerDown)

    this.playerContainer.layout(this.mapViewport)
    this.ready = this.loadRadar()
  }

  resize(): void {
    if (this.disposed) {
      return
    }

    this.mapViewport = new MapViewport(
      this.screen.width,
      this.screen.height,
      this.definition.width,
      this.definition.height,
    )
    this.relayout()
  }

  override destroy(options?: DestroyOptions): void {
    if (this.disposed) {
      return
    }

    this.disposed = true
    this.off('pointerdown', this.onPointerDown)
    this.playerContainer.destroy()
    this.radar.destroy()
    this.callouts.destroy()
    this.unloadTexture()
    super.destroy({ children: false })
  }

  private relayout(): void {
    this.radar.position.set(this.mapViewport.offsetX, this.mapViewport.offsetY)
    this.radar.setSize(this.mapViewport.displayWidth, this.mapViewport.displayHeight)

    if (this.callouts.visible) {
      this.callouts.render(this.mapViewport)
    }

    this.playerContainer.layout(this.mapViewport)
  }

  private readonly onPointerDown = (event: FederatedPointerEvent): void => {
    if (event.button !== 0 || this.playerContainer.isPlaced) {
      return
    }

    event.stopPropagation()
    this.playerContainer.placeAt(event.global)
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
