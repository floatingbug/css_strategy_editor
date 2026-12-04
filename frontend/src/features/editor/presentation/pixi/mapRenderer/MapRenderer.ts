import type { PixiApp } from '../PixiApp'
import { GridRenderer } from './GridRenderer'
import { PlaceholderLabel } from './PlaceholderLabel'

/**
 * Komponiert die Kartenfläche: fügt Raster und Platzhaltertext der Stage
 * hinzu, verteilt Größenänderungen und räumt beide Objekte wieder auf.
 */
export class MapRenderer {
  private readonly app: PixiApp
  private readonly grid = new GridRenderer()
  private readonly label: PlaceholderLabel
  private mounted = false

  constructor(app: PixiApp, placeholderText: string) {
    this.app = app
    this.label = new PlaceholderLabel(placeholderText)
  }

  mount(): void {
    if (this.mounted) {
      return
    }

    this.app.stage.addChild(this.grid.displayObject, this.label.displayObject)

    this.mounted = true
    this.resize()
  }

  resize(): void {
    const { width, height } = this.app.screen

    this.grid.render(width, height)
    this.label.layout(width, height)
  }

  destroy(): void {
    if (this.mounted) {
      this.app.stage.removeChild(this.grid.displayObject, this.label.displayObject)

      this.mounted = false
    }

    this.grid.destroy()
    this.label.destroy()
  }
}
