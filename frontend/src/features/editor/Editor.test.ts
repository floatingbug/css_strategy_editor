import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MapViewport } from './presentation/pixi/mapRenderer/MapViewport'

const pixiMock = vi.hoisted(() => {
  const appInit = vi.fn()
  const appResize = vi.fn()
  const appDestroy = vi.fn()
  const rendererMount = vi.fn()
  const rendererResize = vi.fn()
  const rendererDestroy = vi.fn()
  const rendererRenderPlayerState = vi.fn()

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
    readonly map: unknown
    readonly mapController: unknown
    readonly viewport = new MapViewport(800, 450, 2048, 2048)
    readonly mount = rendererMount
    readonly resize = rendererResize
    readonly destroy = rendererDestroy
    readonly renderPlayerState = rendererRenderPlayerState

    constructor(app: unknown, map: unknown, mapController: unknown) {
      this.app = app
      this.map = map
      this.mapController = mapController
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
    rendererRenderPlayerState,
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

  it('lädt Mirage und übergibt die MapDefinition an den MapRenderer', async () => {
    const host = document.createElement('div')
    const editor = new Editor()

    await editor.init(host)

    const app = pixiMock.PixiApp.instances[0]
    const renderer = pixiMock.MapRenderer.instances[0]

    expect(pixiMock.appInit).toHaveBeenCalledTimes(1)
    expect(pixiMock.appInit).toHaveBeenCalledWith(host)
    expect(renderer?.app).toBe(app)
    expect(renderer?.map).toMatchObject({
      id: 'de_mirage',
      name: 'Mirage',
      width: 2048,
      height: 2048,
      imagePath: expect.any(String),
    })
    expect(renderer?.mapController).toBeDefined()
    expect(pixiMock.rendererMount).toHaveBeenCalledTimes(1)
  })

  it('initialisiert nur einmal', async () => {
    const editor = new Editor()

    await editor.init(document.createElement('div'))
    await editor.init(document.createElement('div'))

    expect(pixiMock.appInit).toHaveBeenCalledTimes(1)
    expect(pixiMock.MapRenderer.instances).toHaveLength(1)
  })

  it('delegiert Resize an App und Renderer', async () => {
    const editor = new Editor()

    editor.resize(800, 450)

    expect(pixiMock.appResize).not.toHaveBeenCalled()
    expect(pixiMock.rendererResize).not.toHaveBeenCalled()

    await editor.init(document.createElement('div'))
    editor.resize(800, 450)

    expect(pixiMock.appResize).toHaveBeenCalledWith(800, 450)
    expect(pixiMock.rendererResize).toHaveBeenCalledTimes(1)
  })

  it('zerstört zuerst den Renderer und dann die App', async () => {
    const editor = new Editor()

    await editor.init(document.createElement('div'))
    editor.destroy()

    expect(pixiMock.rendererDestroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.appDestroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.rendererDestroy.mock.invocationCallOrder[0]).toBeLessThan(
      pixiMock.appDestroy.mock.invocationCallOrder[0]!,
    )
  })

  it('erkennt den Callout über den MapController und benachrichtigt den Callback', async () => {
    const changes: {
      player: { mapId: string } | null
      area: { name: string } | null
      matchType: string
    }[] = []
    const editor = new Editor({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await editor.init(document.createElement('div'))

    const renderer = pixiMock.MapRenderer.instances[0]!
    const controller = renderer.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 316.77115, y: 307.20915 }, 0)

    expect(changes).toHaveLength(1)
    expect(changes[0]?.player?.mapId).toBe('de_mirage')
    expect(changes[0]?.area?.name).toBe('CTSpawn')
    expect(changes[0]?.matchType).toBe('exact')
    expect(pixiMock.rendererRenderPlayerState).toHaveBeenCalledTimes(1)
  })

  it('ignoriert Positionen außerhalb der Silhouette', async () => {
    const changes: unknown[] = []
    const editor = new Editor({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await editor.init(document.createElement('div'))

    const renderer = pixiMock.MapRenderer.instances[0]!
    const controller = renderer.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 0, y: 0 }, 0)

    expect(changes).toHaveLength(0)
    expect(pixiMock.rendererRenderPlayerState).not.toHaveBeenCalled()
  })

  it('weist innerhalb der Silhouette den nächstgelegenen Callout zu', async () => {
    const changes: { area: { name: string } | null; matchType: string }[] = []
    const editor = new Editor({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await editor.init(document.createElement('div'))

    const renderer = pixiMock.MapRenderer.instances[0]!
    const controller = renderer.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 467.5, y: 90 }, 0)

    expect(changes[0]?.area?.name).toBe('House')
    expect(changes[0]?.matchType).toBe('nearest')
  })

  it('aktualisiert den erkannten Callout bei Positionsänderungen', async () => {
    const changes: { area: { name: string } | null }[] = []
    const editor = new Editor({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await editor.init(document.createElement('div'))

    const renderer = pixiMock.MapRenderer.instances[0]!
    const controller = renderer.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 316.77115, y: 307.20915 }, 0)
    controller.handlePointerDown({ x: 408.4519, y: 212.9589 }, 0)

    expect(changes.map((change) => change.area?.name)).toEqual(['CTSpawn', 'Middle'])
  })
})
