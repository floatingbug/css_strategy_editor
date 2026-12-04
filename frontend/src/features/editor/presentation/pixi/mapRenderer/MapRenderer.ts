import { Assets, Sprite } from 'pixi.js'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import type { PixiApp } from '../PixiApp'
import { MapViewport } from './MapViewport'

/**
 * Zeichnet die aktive Radar-Map proportional skaliert und zentriert auf die
 * Pixi-Stage. Der Viewport stellt die gemeinsame Grundlage für spätere
 * Callout- und Spielerdarstellungen bereit.
 */
export class MapRenderer {
  private readonly app: PixiApp
  private readonly map: MapDefinition
  private mapViewport: MapViewport
  private sprite: Sprite | null = null
  private mountPromise: Promise<void> | null = null
  private destroyed = false

  constructor(app: PixiApp, map: MapDefinition) {
    this.app = app
    this.map = map
    this.mapViewport = new MapViewport(app.screen.width, app.screen.height, map.width, map.height)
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

  resize(): void {
    const { width, height } = this.app.screen

    this.mapViewport = new MapViewport(width, height, this.map.width, this.map.height)

    if (!this.sprite) {
      return
    }

    this.sprite.position.set(this.mapViewport.offsetX, this.mapViewport.offsetY)
    this.sprite.setSize(this.mapViewport.displayWidth, this.mapViewport.displayHeight)
  }

  destroy(): void {
    this.destroyed = true

    if (!this.sprite) {
      return
    }

    this.app.stage.removeChild(this.sprite)
    this.sprite.destroy()
    this.sprite = null
    this.unloadTexture()
  }

  private async loadAndMount(): Promise<void> {
    const texture = await Assets.load(this.map.imagePath)

    if (this.destroyed) {
      this.unloadTexture()
      return
    }

    const sprite = new Sprite(texture)

    this.sprite = sprite
    this.app.stage.addChild(sprite)
    this.resize()
  }

  private unloadTexture(): void {
    void Assets.unload(this.map.imagePath).catch(() => undefined)
  }
}
