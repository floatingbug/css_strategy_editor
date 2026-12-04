import { beforeEach, describe, expect, it, vi } from 'vitest'

const pixiMock = vi.hoisted(() => {
  const appInit = vi.fn()
  const appResize = vi.fn()
  const appDestroy = vi.fn()
  const rendererMount = vi.fn()
  const rendererResize = vi.fn()
  const rendererDestroy = vi.fn()

  class PixiApp {
    static instances: PixiApp[] = []

    readonly init = appInit
    readonly resize = appResize
    readonly destroy = appDestroy

    constructor() {
      PixiApp.instances.push(this)
    }
  }

  class MapRenderer {
    static instances: MapRenderer[] = []

    readonly app: unknown
    readonly placeholderText: string
    readonly mount = rendererMount
    readonly resize = rendererResize
    readonly destroy = rendererDestroy

    constructor(app: unknown, placeholderText: string) {
      this.app = app
      this.placeholderText = placeholderText
      MapRenderer.instances.push(this)
    }
  }

  return {
    PixiApp,
    MapRenderer,
    appInit,
    appResize,
    appDestroy,
    rendererMount,
    rendererResize,
    rendererDestroy,
  }
})

vi.mock('./presentation/pixi/PixiApp', () => ({ PixiApp: pixiMock.PixiApp }))
vi.mock('./presentation/pixi/mapRenderer', () => ({ MapRenderer: pixiMock.MapRenderer }))

import { Editor } from './Editor'

describe('Editor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.PixiApp.instances = []
    pixiMock.MapRenderer.instances = []
  })

  it('erzeugt die PixiApp und übergibt sie an den MapRenderer', async () => {
    const host = document.createElement('div')
    const editor = new Editor({ placeholderText: 'Kartenfläche' })

    await editor.init(host)

    const app = pixiMock.PixiApp.instances[0]
    const renderer = pixiMock.MapRenderer.instances[0]

    expect(pixiMock.appInit).toHaveBeenCalledTimes(1)
    expect(pixiMock.appInit).toHaveBeenCalledWith(host)
    expect(renderer?.app).toBe(app)
    expect(renderer?.placeholderText).toBe('Kartenfläche')
    expect(pixiMock.rendererMount).toHaveBeenCalledTimes(1)
  })

  it('initialisiert nur einmal', async () => {
    const editor = new Editor({ placeholderText: 'Kartenfläche' })

    await editor.init(document.createElement('div'))
    await editor.init(document.createElement('div'))

    expect(pixiMock.appInit).toHaveBeenCalledTimes(1)
    expect(pixiMock.MapRenderer.instances).toHaveLength(1)
  })

  it('delegiert Resize an App und Renderer', async () => {
    const editor = new Editor({ placeholderText: 'Kartenfläche' })

    editor.resize(800, 450)

    expect(pixiMock.appResize).not.toHaveBeenCalled()
    expect(pixiMock.rendererResize).not.toHaveBeenCalled()

    await editor.init(document.createElement('div'))
    editor.resize(800, 450)

    expect(pixiMock.appResize).toHaveBeenCalledWith(800, 450)
    expect(pixiMock.rendererResize).toHaveBeenCalledTimes(1)
  })

  it('zerstört zuerst den Renderer und dann die App', async () => {
    const editor = new Editor({ placeholderText: 'Kartenfläche' })

    await editor.init(document.createElement('div'))
    editor.destroy()

    expect(pixiMock.rendererDestroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.appDestroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.rendererDestroy.mock.invocationCallOrder[0]).toBeLessThan(
      pixiMock.appDestroy.mock.invocationCallOrder[0]!,
    )
  })
})
