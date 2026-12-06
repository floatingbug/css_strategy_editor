import { Assets, Sprite } from 'pixi.js'
import type { Container } from 'pixi.js'

import type { MapViewport } from './MapViewport'

/**
 * Lädt, positioniert und zerstört das Radar-Sprite. Die Klasse kapselt das
 * asynchrone Asset-Laden und die Ressourcenfreigabe, damit MapRenderer nur
 * die Komposition der Darstellung übernimmt.
 */
export class RadarSpriteRenderer {
  private readonly imagePath: string
  private sprite: Sprite | null = null
  private stage: Container | null = null
  private mountPromise: Promise<void> | null = null
  private textureLoaded = false
  private destroyed = false

  constructor(imagePath: string) {
    this.imagePath = imagePath
  }

  mount(stage: Container): Promise<void> {
    if (this.destroyed) {
      return Promise.resolve()
    }

    if (!this.mountPromise) {
      this.mountPromise = this.loadAndMount(stage)
    }

    return this.mountPromise
  }

  layout(viewport: MapViewport): void {
    if (!this.sprite) {
      return
    }

    this.sprite.position.set(viewport.offsetX, viewport.offsetY)
    this.sprite.setSize(viewport.displayWidth, viewport.displayHeight)
  }

  destroy(): void {
    if (this.destroyed) {
      return
    }

    this.destroyed = true

    if (!this.sprite) {
      return
    }

    if (this.stage) {
      this.stage.removeChild(this.sprite)
    }

    this.sprite.destroy()
    this.sprite = null
    this.unloadTexture()
  }

  private async loadAndMount(stage: Container): Promise<void> {
    const texture = await Assets.load(this.imagePath)
    this.textureLoaded = true

    if (this.destroyed) {
      this.unloadTexture()
      return
    }

    const sprite = new Sprite(texture)

    this.stage = stage
    this.sprite = sprite
    stage.addChild(sprite)
  }

  private unloadTexture(): void {
    if (!this.textureLoaded) {
      return
    }

    this.textureLoaded = false
    void Assets.unload(this.imagePath).catch(() => undefined)
  }
}
