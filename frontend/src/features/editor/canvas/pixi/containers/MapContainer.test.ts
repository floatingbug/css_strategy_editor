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

function pointerEvent(x: number, y: number, button = 0): FederatedPointerEvent {
  return {
    global: { x, y },
    button,
    stopPropagation: vi.fn(),
  } as unknown as FederatedPointerEvent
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
