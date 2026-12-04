import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PixiApp } from '../PixiApp'

const rendererMock = vi.hoisted(() => {
  const gridRender = vi.fn()
  const gridDestroy = vi.fn()
  const labelLayout = vi.fn()
  const labelDestroy = vi.fn()

  class GridRenderer {
    static instances: GridRenderer[] = []

    readonly displayObject = { kind: 'grid' }
    readonly render = gridRender
    readonly destroy = gridDestroy

    constructor() {
      GridRenderer.instances.push(this)
    }
  }

  class PlaceholderLabel {
    static instances: PlaceholderLabel[] = []

    readonly displayObject = { kind: 'label' }
    readonly layout = labelLayout
    readonly destroy = labelDestroy
    readonly text: string

    constructor(text: string) {
      this.text = text
      PlaceholderLabel.instances.push(this)
    }
  }

  return { GridRenderer, PlaceholderLabel, gridRender, gridDestroy, labelLayout, labelDestroy }
})

vi.mock('./GridRenderer', () => ({ GridRenderer: rendererMock.GridRenderer }))
vi.mock('./PlaceholderLabel', () => ({ PlaceholderLabel: rendererMock.PlaceholderLabel }))

import { MapRenderer } from './MapRenderer'

function createApp(width: number, height: number) {
  const stage = { addChild: vi.fn(), removeChild: vi.fn() }
  const screen = { width, height }
  const app = { stage, screen } as unknown as PixiApp

  return { app, stage, screen }
}

describe('MapRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    rendererMock.GridRenderer.instances = []
    rendererMock.PlaceholderLabel.instances = []
  })

  it('übergibt den Platzhaltertext an das Label', () => {
    const { app } = createApp(400, 200)

    new MapRenderer(app, 'Kartenfläche')

    expect(rendererMock.PlaceholderLabel.instances[0]?.text).toBe('Kartenfläche')
  })

  it('mountet Raster und Label einmalig und rendert sie', () => {
    const { app, stage } = createApp(400, 200)
    const renderer = new MapRenderer(app, 'Kartenfläche')

    const grid = rendererMock.GridRenderer.instances[0]!
    const label = rendererMock.PlaceholderLabel.instances[0]!

    renderer.mount()

    expect(stage.addChild).toHaveBeenCalledTimes(1)
    expect(stage.addChild).toHaveBeenCalledWith(grid.displayObject, label.displayObject)
    expect(rendererMock.gridRender).toHaveBeenCalledTimes(1)
    expect(rendererMock.gridRender).toHaveBeenCalledWith(400, 200)
    expect(rendererMock.labelLayout).toHaveBeenCalledTimes(1)
    expect(rendererMock.labelLayout).toHaveBeenCalledWith(400, 200)
  })

  it('mountet nur einmal', () => {
    const { app, stage } = createApp(400, 200)
    const renderer = new MapRenderer(app, 'Kartenfläche')

    renderer.mount()
    renderer.mount()

    expect(stage.addChild).toHaveBeenCalledTimes(1)
    expect(rendererMock.gridRender).toHaveBeenCalledTimes(1)
    expect(rendererMock.labelLayout).toHaveBeenCalledTimes(1)
  })

  it('aktualisiert bei resize mit der aktuellen Bildschirmgröße', () => {
    const { app, screen } = createApp(400, 200)
    const renderer = new MapRenderer(app, 'Kartenfläche')

    renderer.mount()

    screen.width = 800
    screen.height = 400
    renderer.resize()

    expect(rendererMock.gridRender).toHaveBeenLastCalledWith(800, 400)
    expect(rendererMock.labelLayout).toHaveBeenLastCalledWith(800, 400)
    expect(rendererMock.gridRender).toHaveBeenCalledTimes(2)
  })

  it('entfernt und zerstört Raster und Label beim Aufräumen', () => {
    const { app, stage } = createApp(400, 200)
    const renderer = new MapRenderer(app, 'Kartenfläche')

    const grid = rendererMock.GridRenderer.instances[0]!
    const label = rendererMock.PlaceholderLabel.instances[0]!

    renderer.mount()
    renderer.destroy()

    expect(stage.removeChild).toHaveBeenCalledWith(grid.displayObject, label.displayObject)
    expect(rendererMock.gridDestroy).toHaveBeenCalledTimes(1)
    expect(rendererMock.labelDestroy).toHaveBeenCalledTimes(1)
  })

  it('zerstört Raster und Label auch ohne vorheriges Mounten', () => {
    const { app, stage } = createApp(400, 200)
    const renderer = new MapRenderer(app, 'Kartenfläche')

    renderer.destroy()

    expect(stage.removeChild).not.toHaveBeenCalled()
    expect(rendererMock.gridDestroy).toHaveBeenCalledTimes(1)
    expect(rendererMock.labelDestroy).toHaveBeenCalledTimes(1)
  })
})
