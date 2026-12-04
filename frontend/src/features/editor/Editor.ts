import { PixiApp } from './presentation/pixi/PixiApp'
import { MapRenderer } from './presentation/pixi/mapRenderer'

export interface EditorOptions {
  placeholderText: string
}

/**
 * Fassade für die Kartenfläche: erzeugt die PixiApp, übergibt sie an den
 * MapRenderer und kapselt Initialisierung, Resize und Aufräumen.
 */
export class Editor {
  private readonly app = new PixiApp()
  private readonly placeholderText: string
  private renderer: MapRenderer | null = null

  constructor({ placeholderText }: EditorOptions) {
    this.placeholderText = placeholderText
  }

  async init(host: HTMLElement): Promise<void> {
    if (this.renderer) {
      return
    }

    await this.app.init(host)
    this.renderer = new MapRenderer(this.app, this.placeholderText)
    this.renderer.mount()
  }

  resize(width: number, height: number): void {
    if (!this.renderer) {
      return
    }

    this.app.resize(width, height)
    this.renderer.resize()
  }

  destroy(): void {
    this.renderer?.destroy()
    this.renderer = null
    this.app.destroy()
  }
}
