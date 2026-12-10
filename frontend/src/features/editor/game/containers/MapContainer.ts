import { Assets, Container, Sprite } from 'pixi.js'
import type { DestroyOptions } from 'pixi.js'

import type { MapViewport } from '../pixi/MapViewport'

/**
 * Lädt, positioniert und zerstört das Radar-Sprite. Der Container kapselt das
 * asynchrone Asset-Laden und die Ressourcenfreigabe der Kartendarstellung.
 */
export class MapContainer extends Container {
  private sprite: Sprite | null = null
  private mountPromise: Promise<void> | null = null
  private textureLoaded = false
  private disposed = false

  constructor(private readonly imagePath: string) {
    super()
  }

  mount(): Promise<void> {
    if (this.disposed) {
      return Promise.resolve()
    }

    this.mountPromise ??= this.loadAndMount()

    return this.mountPromise
  }

  layout(viewport: MapViewport): void {
    if (!this.sprite) {
      return
    }

    this.sprite.position.set(viewport.offsetX, viewport.offsetY)
    this.sprite.setSize(viewport.displayWidth, viewport.displayHeight)
  }

  override destroy(options?: DestroyOptions): void {
    if (this.disposed) {
      return
    }

    this.disposed = true
    this.sprite?.destroy()
    this.sprite = null
    this.unloadTexture()
    super.destroy(options)
  }

  private async loadAndMount(): Promise<void> {
    const texture = await Assets.load(this.imagePath)
    this.textureLoaded = true

    if (this.disposed) {
      this.unloadTexture()
      return
    }

    const sprite = new Sprite(texture)

    this.sprite = sprite
    this.addChild(sprite)
  }

  private unloadTexture(): void {
    if (!this.textureLoaded) {
      return
    }

    this.textureLoaded = false
    void Assets.unload(this.imagePath).catch(() => undefined)
  }
}
