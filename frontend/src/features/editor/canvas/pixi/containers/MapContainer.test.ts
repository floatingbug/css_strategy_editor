import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FederatedPointerEvent, Rectangle } from 'pixi.js'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import { MapViewport } from '../MapViewport'
import type { BotsContainer } from './BotsContainer'
import { MapContainer } from './MapContainer'
import type { PlayersContainer } from './PlayersContainer'

const pixiMock = vi.hoisted(() => {
  const assetsLoad = vi.fn()
  const assetsUnload = vi.fn()

  class Container {
    static instances: Container[] = []

    eventMode = 'passive'
    hitArea: unknown = null
    children: unknown[] = []
    handlers = new Map<string, (event: unknown) => void>()
    destroyCalls = 0

    constructor() {
      Container.instances.push(this)
    }

    addChild(...children: unknown[]): this {
      this.children.push(...children)
      return this
    }

    on(event: string, handler: (event: unknown) => void): this {
      this.handlers.set(event, handler)
      return this
    }

    off(event: string, handler: (event: unknown) => void): this {
      if (this.handlers.get(event) === handler) {
        this.handlers.delete(event)
      }

      return this
    }

    destroy(): void {
      this.destroyCalls += 1
    }
  }

  class Sprite {
    static instances: Sprite[] = []

    texture: unknown
    readonly position = { set: vi.fn() }
    readonly setSize = vi.fn()
    readonly destroy = vi.fn()

    constructor() {
      Sprite.instances.push(this)
    }
  }

  return {
    Container,
    Sprite,
    assetsLoad,
    assetsUnload,
    Assets: { load: assetsLoad, unload: assetsUnload },
  }
})

vi.mock('pixi.js', () => ({
  Assets: pixiMock.Assets,
  Container: pixiMock.Container,
  Sprite: pixiMock.Sprite,
}))

const definition: MapDefinition = {
  id: 'de_test',
  name: 'Test',
  imagePath: '/maps/de_test.png',
  width: 2048,
  height: 2048,
  spawnPoints: { T: [], CT: [] },
}

const screen = { width: 800, height: 450 } as unknown as Rectangle

class TestMapContainer extends MapContainer {
  constructor(playersContainer: PlayersContainer, botsContainer: BotsContainer) {
    super(definition, screen, playersContainer, botsContainer)
  }
}

function createPlayersContainer() {
  return {
    hasUnplacedPlayer: true,
    layout: vi.fn(),
    placeAt: vi.fn(),
    destroy: vi.fn(),
  }
}

function createBotsContainer() {
  return {
    hasUnplacedBot: false,
    layout: vi.fn(),
    placeAt: vi.fn(),
    destroy: vi.fn(),
  }
}

type PointerEventMock = FederatedPointerEvent & {
  readonly stopPropagation: ReturnType<typeof vi.fn>
  readonly preventDefault: ReturnType<typeof vi.fn>
}

function pointerEvent(
  x: number,
  y: number,
  { button = 0, ctrlKey = false }: { readonly button?: number; readonly ctrlKey?: boolean } = {},
): PointerEventMock {
  return {
    global: { x, y },
    button,
    ctrlKey,
    stopPropagation: vi.fn(),
    preventDefault: vi.fn(),
  } as unknown as PointerEventMock
}

describe('MapContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    screen.width = 800
    screen.height = 450
    pixiMock.Container.instances = []
    pixiMock.Sprite.instances = []
    pixiMock.assetsLoad.mockResolvedValue({ kind: 'texture' })
    pixiMock.assetsUnload.mockResolvedValue(undefined)
  })

  function createContainer() {
    const playersContainer = createPlayersContainer()
    const botsContainer = createBotsContainer()
    const container = new TestMapContainer(
      playersContainer as unknown as PlayersContainer,
      botsContainer as unknown as BotsContainer,
    )

    return { container, playersContainer, botsContainer }
  }

  it('lädt das Radar und hängt die übergebenen Container ein', async () => {
    const { container, playersContainer, botsContainer } = createContainer()

    await container.ready

    const sprite = pixiMock.Sprite.instances[0]!

    expect(container.definition).toBe(definition)
    expect(pixiMock.assetsLoad).toHaveBeenCalledWith('/maps/de_test.png')
    expect(sprite.texture).toEqual({ kind: 'texture' })
    expect(container.children).toEqual([sprite, playersContainer, botsContainer])
    expect(playersContainer.layout).toHaveBeenCalledWith(expect.any(MapViewport))
    expect(botsContainer.layout).toHaveBeenCalledWith(expect.any(MapViewport))
    expect(pixiMock.Container.instances[0]!.hitArea).toBe(screen)
    expect(pixiMock.Container.instances[0]!.eventMode).toBe('static')
  })

  it('platziert den Spieler beim ersten Klick auf die Karte', () => {
    const { playersContainer } = createContainer()

    const handlers = pixiMock.Container.instances[0]!.handlers

    handlers.get('pointerdown')!(pointerEvent(300, 200))

    expect(playersContainer.placeAt).toHaveBeenCalledWith({ x: 300, y: 200 })
  })

  it('platziert einen unplatzierten Bot, wenn alle Spieler platziert sind', () => {
    const { playersContainer, botsContainer } = createContainer()

    playersContainer.hasUnplacedPlayer = false
    botsContainer.hasUnplacedBot = true

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(300, 200))

    expect(playersContainer.placeAt).not.toHaveBeenCalled()
    expect(botsContainer.placeAt).toHaveBeenCalledWith({ x: 300, y: 200 })
  })

  it('ignoriert weitere Klicks, wenn nichts mehr platziert werden kann', () => {
    const { playersContainer, botsContainer } = createContainer()
    playersContainer.hasUnplacedPlayer = false

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(300, 200))

    expect(playersContainer.placeAt).not.toHaveBeenCalled()
    expect(botsContainer.placeAt).not.toHaveBeenCalled()
  })

  it('legt Radar, Player und Bots bei Resize neu aus', async () => {
    const { container, playersContainer, botsContainer } = createContainer()

    await container.ready

    screen.width = 600
    screen.height = 600
    container.resize()

    expect(pixiMock.Sprite.instances[0]!.setSize).toHaveBeenLastCalledWith(600, 600)

    const viewport = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport
    expect(viewport.displayWidth).toBeCloseTo(600)
    expect(botsContainer.layout).toHaveBeenCalled()
  })

  it('zoomt die Karte um den Mauszeiger und legt alles neu aus', async () => {
    const { container, playersContainer, botsContainer } = createContainer()

    await container.ready

    const focal = { x: 400, y: 225 }
    const before = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport
    const normalizedBefore = before.screenToNormalized(focal)

    vi.clearAllMocks()
    container.zoomAt(focal, -100)

    const after = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport
    const sprite = pixiMock.Sprite.instances[0]!

    expect(after.zoom).toBeGreaterThan(1)
    expect(after.screenToNormalized(focal).x).toBeCloseTo(normalizedBefore.x)
    expect(after.screenToNormalized(focal).y).toBeCloseTo(normalizedBefore.y)
    expect(botsContainer.layout).toHaveBeenCalledWith(after)
    expect(sprite.position.set).toHaveBeenCalledWith(after.offsetX, after.offsetY)
    expect(sprite.setSize).toHaveBeenCalledWith(after.displayWidth, after.displayHeight)
  })

  it('zoomt nicht unter die eingepasste Ansicht heraus', async () => {
    const { container, playersContainer } = createContainer()

    await container.ready
    vi.clearAllMocks()
    container.zoomAt({ x: 400, y: 225 }, 100)

    expect(playersContainer.layout).not.toHaveBeenCalled()
  })

  it('behält den Zoom beim Resize bei', async () => {
    const { container, playersContainer } = createContainer()

    await container.ready
    container.zoomAt({ x: 400, y: 225 }, -100)

    const zoomed = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport

    screen.width = 600
    screen.height = 600
    container.resize()

    const resized = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport

    expect(resized.zoom).toBeCloseTo(zoomed.zoom)
    expect(resized.displayWidth).toBeGreaterThan(600)
  })

  it('ignoriert Zoom nach dem Destroy', async () => {
    const { container, playersContainer } = createContainer()

    await container.ready
    container.destroy()
    vi.clearAllMocks()
    container.zoomAt({ x: 400, y: 225 }, -100)

    expect(playersContainer.layout).not.toHaveBeenCalled()
  })

  it('verschiebt die gezoomte Map mit Strg und linker Maustaste', async () => {
    const { container, playersContainer } = createContainer()

    await container.ready
    container.zoomAt({ x: 400, y: 225 }, -500)
    const before = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport

    vi.clearAllMocks()

    const handlers = pixiMock.Container.instances[0]!.handlers
    const down = pointerEvent(300, 200, { ctrlKey: true })

    handlers.get('pointerdown')!(down)
    handlers.get('globalpointermove')!(pointerEvent(350, 230))

    const after = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport

    expect(down.stopPropagation).toHaveBeenCalledTimes(1)
    expect(down.preventDefault).toHaveBeenCalledTimes(1)
    expect(after.offsetX).toBeCloseTo(before.offsetX + 50)
    expect(after.offsetY).toBeCloseTo(before.offsetY + 30)
    expect(playersContainer.placeAt).not.toHaveBeenCalled()
  })

  it('verschiebt die gezoomte Map mit der mittleren Maustaste', async () => {
    const { container, playersContainer } = createContainer()

    await container.ready
    container.zoomAt({ x: 400, y: 225 }, -500)
    const before = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport

    vi.clearAllMocks()

    const handlers = pixiMock.Container.instances[0]!.handlers
    const down = pointerEvent(300, 200, { button: 1 })

    handlers.get('pointerdown')!(down)
    handlers.get('globalpointermove')!(pointerEvent(280, 220))

    const after = playersContainer.layout.mock.calls.at(-1)?.[0] as MapViewport

    expect(down.preventDefault).toHaveBeenCalledTimes(1)
    expect(after.offsetX).toBeCloseTo(before.offsetX - 20)
    expect(after.offsetY).toBeCloseTo(before.offsetY + 20)
  })

  it('verschiebt die Map nicht mit normalem Linksklick oder im Zoom 1', async () => {
    const { container, playersContainer } = createContainer()

    await container.ready
    playersContainer.hasUnplacedPlayer = false
    vi.clearAllMocks()

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(300, 200))
    handlers.get('globalpointermove')!(pointerEvent(350, 230))

    expect(playersContainer.layout).not.toHaveBeenCalled()

    container.zoomAt({ x: 400, y: 225 }, -500)
    vi.clearAllMocks()
    container.zoomAt({ x: 400, y: 225 }, 5000)
    vi.clearAllMocks()

    handlers.get('pointerdown')!(pointerEvent(300, 200, { ctrlKey: true }))
    handlers.get('globalpointermove')!(pointerEvent(350, 230))

    expect(playersContainer.layout).not.toHaveBeenCalled()
  })

  it('beendet das Verschieben beim Loslassen', async () => {
    const { container, playersContainer } = createContainer()

    await container.ready
    container.zoomAt({ x: 400, y: 225 }, -500)
    vi.clearAllMocks()

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(300, 200, { ctrlKey: true }))
    handlers.get('pointerup')!(pointerEvent(300, 200))
    handlers.get('globalpointermove')!(pointerEvent(350, 230))

    expect(playersContainer.layout).not.toHaveBeenCalled()
  })

  it('entfernt die Pan-Listener beim Destroy', async () => {
    const { container } = createContainer()

    await container.ready
    container.destroy()

    const handlers = pixiMock.Container.instances[0]!.handlers

    expect(handlers.has('globalpointermove')).toBe(false)
    expect(handlers.has('pointerup')).toBe(false)
    expect(handlers.has('pointerupoutside')).toBe(false)
    expect(handlers.has('pointercancel')).toBe(false)
  })

  it('zerstört Player, Bots, Radar und entlädt die Textur', async () => {
    const { container, playersContainer, botsContainer } = createContainer()

    await container.ready
    container.destroy()

    expect(playersContainer.destroy).toHaveBeenCalledTimes(1)
    expect(botsContainer.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.Sprite.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_test.png')
    expect(pixiMock.Container.instances[0]!.destroyCalls).toBe(1)
  })

  it('setzt nach einem Destroy während des Ladens keine Textur', async () => {
    let resolveTexture: (value: unknown) => void = () => {}

    pixiMock.assetsLoad.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveTexture = resolve
      }),
    )

    const { container } = createContainer()

    container.destroy()
    resolveTexture({ kind: 'texture' })
    await container.ready

    expect(pixiMock.Sprite.instances[0]!.texture).toBeUndefined()
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_test.png')
  })
})
