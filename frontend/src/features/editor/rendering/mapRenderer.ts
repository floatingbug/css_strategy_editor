import { Application, Graphics, Text } from 'pixi.js'

const BACKGROUND_COLOR = 0x0b1220
const GRID_COLOR = 0x243247
const LABEL_COLOR = 0xdbe6f5
const GRID_SPACING = 64
const LABEL_HORIZONTAL_PADDING = 48
const MIN_SIZE = 1

export interface MapRendererOptions {
  host: HTMLElement
  placeholderText: string
}

export interface MapRenderer {
  resize: (width: number, height: number) => void
  destroy: () => void
}

function measure(host: HTMLElement): { width: number; height: number } {
  return {
    width: Math.max(host.clientWidth, MIN_SIZE),
    height: Math.max(host.clientHeight, MIN_SIZE),
  }
}

/**
 * Rendert die Kartenfläche mit PixiJS. Der Renderer kennt weder Vue noch Pinia:
 * Er bekommt ein Host-Element und zeichnet den übergebenen Platzhaltertext.
 */
export async function createMapRenderer({
  host,
  placeholderText,
}: MapRendererOptions): Promise<MapRenderer> {
  const initialSize = measure(host)
  const app = new Application()

  try {
    await app.init({
      width: initialSize.width,
      height: initialSize.height,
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

  const grid = new Graphics()
  const label = new Text({
    text: placeholderText,
    anchor: 0.5,
    style: {
      fill: LABEL_COLOR,
      fontFamily: 'Instrument Sans Variable, system-ui, sans-serif',
      fontSize: 16,
      align: 'center',
      wordWrap: true,
    },
  })

  app.stage.addChild(grid, label)
  app.canvas.style.display = 'block'
  host.appendChild(app.canvas)

  function draw(): void {
    const width = app.screen.width
    const height = app.screen.height

    grid.clear()
    grid.rect(0, 0, width, height).fill(BACKGROUND_COLOR)

    for (let x = GRID_SPACING; x < width; x += GRID_SPACING) {
      grid.moveTo(x, 0).lineTo(x, height)
    }

    for (let y = GRID_SPACING; y < height; y += GRID_SPACING) {
      grid.moveTo(0, y).lineTo(width, y)
    }

    grid.stroke({ width: 1, color: GRID_COLOR, alpha: 0.8 })

    label.style.wordWrapWidth = Math.max(width - LABEL_HORIZONTAL_PADDING, MIN_SIZE)
    label.position.set(width / 2, height / 2)
  }

  draw()

  return {
    resize(width: number, height: number): void {
      app.renderer.resize(Math.max(width, MIN_SIZE), Math.max(height, MIN_SIZE))
      draw()
    },
    destroy(): void {
      app.destroy({ removeView: true }, { children: true })
    },
  }
}
