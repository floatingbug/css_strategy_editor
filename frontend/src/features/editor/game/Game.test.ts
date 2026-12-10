import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MapViewport } from './pixi/MapViewport'

const pixiMock = vi.hoisted(() => {
  const appInit = vi.fn()
  const appResize = vi.fn()
  const appDestroy = vi.fn()
  const stageAddChild = vi.fn()
  const stageMount = vi.fn()
  const stageResize = vi.fn()
  const stageDestroy = vi.fn()
  const stageRenderPlayerState = vi.fn()

  class PixiApp {
    static instances: PixiApp[] = []

    readonly init = appInit
    readonly resize = appResize
    readonly destroy = appDestroy
    readonly stage = { addChild: stageAddChild }

    constructor() {
      PixiApp.instances.push(this)
    }
  }

  class EditorStage {
    static instances: EditorStage[] = []

    readonly app: unknown
    readonly map: unknown
    readonly mapController: unknown
    readonly viewport = new MapViewport(800, 450, 2048, 2048)
    readonly mount = stageMount
    readonly resize = stageResize
    readonly destroy = stageDestroy
    readonly renderPlayerState = stageRenderPlayerState

    constructor(app: unknown, map: unknown, mapController: unknown) {
      this.app = app
      this.map = map
      this.mapController = mapController
      EditorStage.instances.push(this)
    }
  }

  return {
    PixiApp,
    EditorStage,
    appInit,
    appResize,
    appDestroy,
    stageAddChild,
    stageMount,
    stageResize,
    stageDestroy,
    stageRenderPlayerState,
  }
})

vi.mock('./pixi/PixiApp', () => ({ PixiApp: pixiMock.PixiApp }))
vi.mock('./stages/EditorStage', () => ({ EditorStage: pixiMock.EditorStage }))

import { Game } from './Game'

describe('Game', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.PixiApp.instances = []
    pixiMock.EditorStage.instances = []
  })

  it('lädt Mirage und übergibt die MapDefinition an die EditorStage', async () => {
    const host = document.createElement('div')
    const game = new Game()

    await game.init(host)

    const app = pixiMock.PixiApp.instances[0]
    const stage = pixiMock.EditorStage.instances[0]

    expect(pixiMock.appInit).toHaveBeenCalledTimes(1)
    expect(pixiMock.appInit).toHaveBeenCalledWith(host)
    expect(stage?.app).toBe(app)
    expect(stage?.map).toMatchObject({
      id: 'de_mirage',
      name: 'Mirage',
      width: 2048,
      height: 2048,
      imagePath: expect.any(String),
    })
    expect(stage?.mapController).toBeDefined()
    expect(pixiMock.stageAddChild).toHaveBeenCalledWith(stage)
    expect(pixiMock.stageMount).toHaveBeenCalledTimes(1)
  })

  it('initialisiert nur einmal', async () => {
    const game = new Game()

    await game.init(document.createElement('div'))
    await game.init(document.createElement('div'))

    expect(pixiMock.appInit).toHaveBeenCalledTimes(1)
    expect(pixiMock.EditorStage.instances).toHaveLength(1)
  })

  it('delegiert Resize an App und Stage', async () => {
    const game = new Game()

    game.resize(800, 450)

    expect(pixiMock.appResize).toHaveBeenCalledWith(800, 450)
    expect(pixiMock.stageResize).not.toHaveBeenCalled()

    await game.init(document.createElement('div'))
    game.resize(800, 450)

    expect(pixiMock.stageResize).toHaveBeenCalledTimes(1)
  })

  it('zerstört zuerst die Stage und dann die App', async () => {
    const game = new Game()

    await game.init(document.createElement('div'))
    game.destroy()

    expect(pixiMock.stageDestroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.appDestroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.stageDestroy.mock.invocationCallOrder[0]).toBeLessThan(
      pixiMock.appDestroy.mock.invocationCallOrder[0]!,
    )
  })

  it('erkennt den Callout über den MapController und benachrichtigt den Callback', async () => {
    const changes: {
      player: { mapId: string; position: { x: number; y: number } | null } | null
      area: { name: string } | null
      matchType: string
    }[] = []
    const game = new Game({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await game.init(document.createElement('div'))

    const stage = pixiMock.EditorStage.instances[0]!
    const controller = stage.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 316.77115, y: 307.20915 }, 0)

    expect(changes).toHaveLength(1)
    expect(changes[0]?.player?.mapId).toBe('de_mirage')
    expect(changes[0]?.player?.position?.x).toBeCloseTo((316.77115 - 175) / 450)
    expect(changes[0]?.area?.name).toBe('CTSpawn')
    expect(changes[0]?.matchType).toBe('exact')
    expect(pixiMock.stageRenderPlayerState).toHaveBeenCalledTimes(1)
  })

  it('ignoriert Positionen außerhalb der Silhouette', async () => {
    const changes: unknown[] = []
    const game = new Game({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await game.init(document.createElement('div'))

    const stage = pixiMock.EditorStage.instances[0]!
    const controller = stage.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 0, y: 0 }, 0)

    expect(changes).toHaveLength(0)
    expect(pixiMock.stageRenderPlayerState).not.toHaveBeenCalled()
  })

  it('weist innerhalb der Silhouette den nächstgelegenen Callout zu', async () => {
    const changes: { area: { name: string } | null; matchType: string }[] = []
    const game = new Game({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await game.init(document.createElement('div'))

    const stage = pixiMock.EditorStage.instances[0]!
    const controller = stage.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 467.5, y: 90 }, 0)

    expect(changes[0]?.area?.name).toBe('House')
    expect(changes[0]?.matchType).toBe('nearest')
  })

  it('aktualisiert den erkannten Callout bei Positionsänderungen', async () => {
    const changes: { area: { name: string } | null }[] = []
    const game = new Game({
      onPlayerCalloutChange: (change) => changes.push(change),
    })

    await game.init(document.createElement('div'))

    const stage = pixiMock.EditorStage.instances[0]!
    const controller = stage.mapController as {
      handlePointerDown: (point: { x: number; y: number }, button: number) => void
    }

    controller.handlePointerDown({ x: 316.77115, y: 307.20915 }, 0)
    controller.handlePointerDown({ x: 408.4519, y: 212.9589 }, 0)

    expect(changes.map((change) => change.area?.name)).toEqual(['CTSpawn', 'Middle'])
  })
})
