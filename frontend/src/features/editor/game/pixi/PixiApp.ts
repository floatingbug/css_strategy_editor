import { Application } from 'pixi.js'
import type { Container, Rectangle } from 'pixi.js'

const BACKGROUND_COLOR = 0x0b1220
const MIN_SIZE = 1

function measure(host: HTMLElement): { width: number; height: number } {
  return {
    width: Math.max(host.clientWidth, MIN_SIZE),
    height: Math.max(host.clientHeight, MIN_SIZE),
  }
}

/**
 * Kapselt den Lebenszyklus der PixiJS-Application. Der Renderer bekommt eine
 * PixiApp-Instanz und arbeitet nur über deren Stage und Screen.
 */
export class PixiApp {
  private app: Application | null = null

  get application(): Application {
    if (!this.app) {
      throw new Error('PixiApp wurde nicht initialisiert.')
    }

    return this.app
  }

  get stage(): Container {
    return this.application.stage
  }

  get screen(): Rectangle {
    return this.application.screen
  }

  get canvas(): HTMLCanvasElement {
    return this.application.canvas
  }

  async init(host: HTMLElement): Promise<void> {
    if (this.app) {
      return
    }

    const { width, height } = measure(host)
    const app = new Application()

    try {
      await app.init({
        width,
        height,
        background: BACKGROUND_COLOR,
        antialias: true,
        autoDensity: true,
        resolution: window.devicePixelRatio || 1,
      })
    } catch (error) {
      try {
        app.destroy({ removeView: true }, { children: true })
      } catch {
        // Die Initialisierung ist bereits fehlgeschlagen, es bleibt nichts aufzuräumen.
      }

      throw error
    }

    app.canvas.style.display = 'block'
    host.appendChild(app.canvas)
    this.app = app
  }

  resize(width: number, height: number): void {
    this.app?.renderer.resize(Math.max(width, MIN_SIZE), Math.max(height, MIN_SIZE))
  }

  destroy(): void {
    const app = this.app

    if (!app) {
      return
    }

    this.app = null
    app.destroy({ removeView: true }, { children: true })
  }
}
