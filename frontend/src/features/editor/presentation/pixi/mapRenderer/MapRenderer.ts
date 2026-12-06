import type { PlayerCalloutState } from '../../../application/models/PlayerCalloutState'
import type { MapController } from '../../../interface-adapters/controllers/MapController'
import type { MapDefinition } from '../../../domain/models/MapDefinition'
import type { Position } from '../../../domain/value-objects/Position'
import type { PixiApp } from '../PixiApp'
import { PixiMapController } from '../controllers/PixiMapController'
import { CalloutOverlayRenderer } from './CalloutOverlayRenderer'
import { MapViewport } from './MapViewport'
import { PlayerMarkerRenderer } from './PlayerMarkerRenderer'
import { RadarSpriteRenderer } from './RadarSpriteRenderer'

/**
 * Zeichnet die aktive Radar-Map, die Callout-Polygone und den einzelnen
 * Spieler-Marker. Der Viewport stellt die gemeinsame Transformation für alle
 * Darstellungen bereit.
 */
export class MapRenderer {
  private readonly app: PixiApp
  private readonly map: MapDefinition
  private readonly calloutOverlay: CalloutOverlayRenderer
  private readonly playerMarker = new PlayerMarkerRenderer()
  private readonly radar: RadarSpriteRenderer
  private readonly interaction: PixiMapController
  private mapViewport: MapViewport
  private playerPosition: Position | null = null
  private mountPromise: Promise<void> | null = null
  private markerAdded = false
  private destroyed = false

  constructor(app: PixiApp, map: MapDefinition, mapController: MapController) {
    this.app = app
    this.map = map
    this.calloutOverlay = new CalloutOverlayRenderer(map.areas)
    this.radar = new RadarSpriteRenderer(map.imagePath)
    this.mapViewport = new MapViewport(app.screen.width, app.screen.height, map.width, map.height)
    this.interaction = new PixiMapController(app, mapController)
  }

  get viewport(): MapViewport {
    return this.mapViewport
  }

  mount(): Promise<void> {
    if (this.destroyed) {
      return Promise.resolve()
    }

    if (!this.mountPromise) {
      this.mountPromise = this.loadAndMount()
    }

    return this.mountPromise
  }

  renderPlayerState(state: PlayerCalloutState): void {
    this.playerPosition = state.player?.position ?? null
    this.playerMarker.render(this.playerPosition, this.mapViewport)
  }

  resize(): void {
    if (this.destroyed) {
      return
    }

    const { width, height } = this.app.screen

    this.mapViewport = new MapViewport(width, height, this.map.width, this.map.height)
    this.radar.layout(this.mapViewport)

    if (this.playerPosition) {
      this.playerMarker.render(this.playerPosition, this.mapViewport)
    }
  }

  destroy(): void {
    this.destroyed = true
    this.interaction.destroy()
    this.radar.destroy()

    if (this.markerAdded) {
      this.app.stage.removeChild(this.playerMarker.displayObject)
      this.markerAdded = false
    }

    this.calloutOverlay.destroy()
    this.playerMarker.destroy()
  }

  private async loadAndMount(): Promise<void> {
    await this.radar.mount(this.app.stage)

    if (this.destroyed) {
      return
    }

    this.app.stage.addChild(
      // this.calloutOverlay.displayObject,
      this.playerMarker.displayObject,
    )
    this.markerAdded = true
    this.interaction.attach()
    this.resize()
  }
}
