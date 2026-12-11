import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FederatedPointerEvent, Rectangle } from 'pixi.js'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import { MapViewport } from '../MapViewport'
import type { CalloutContainer } from './CalloutContainer'
import { MapContainer } from './MapContainer'
import type { PlayerContainer } from './PlayerContainer'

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
  silhouette: { polygons: [] },
  areas: [],
}

const screen = { width: 800, height: 450 } as unknown as Rectangle

class TestMapContainer extends MapContainer {
  constructor(calloutContainer: CalloutContainer, playerContainer: PlayerContainer) {
    super(definition, screen, calloutContainer, playerContainer)
  }
}

function createCalloutContainer() {
  return {
    visible: false,
    render: vi.fn(),
    destroy: vi.fn(),
  }
}

function createPlayerContainer() {
  return {
    isPlaced: false,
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
    const calloutContainer = createCalloutContainer()
    const playerContainer = createPlayerContainer()
    const container = new TestMapContainer(
      calloutContainer as unknown as CalloutContainer,
      playerContainer as unknown as PlayerContainer,
    )

    return { container, calloutContainer, playerContainer }
  }

  it('lädt das Radar und hängt die übergebenen Container ein', async () => {
    const { container, calloutContainer, playerContainer } = createContainer()

    await container.ready

    const sprite = pixiMock.Sprite.instances[0]!

    expect(container.definition).toBe(definition)
    expect(pixiMock.assetsLoad).toHaveBeenCalledWith('/maps/de_test.png')
    expect(sprite.texture).toEqual({ kind: 'texture' })
    expect(container.children).toEqual([sprite, calloutContainer, playerContainer])
    expect(playerContainer.layout).toHaveBeenCalledWith(expect.any(MapViewport))
    expect(pixiMock.Container.instances[0]!.hitArea).toBe(screen)
    expect(pixiMock.Container.instances[0]!.eventMode).toBe('static')
  })

  it('platziert den Spieler beim ersten Klick auf die Karte', () => {
    const { calloutContainer, playerContainer } = createContainer()

    const handlers = pixiMock.Container.instances[0]!.handlers

    handlers.get('pointerdown')!(pointerEvent(300, 200))

    expect(playerContainer.placeAt).toHaveBeenCalledWith({ x: 300, y: 200 })
    expect(calloutContainer.render).not.toHaveBeenCalled()
  })

  it('ignoriert weitere Klicks, sobald der Spieler platziert ist', () => {
    const { playerContainer } = createContainer()
    playerContainer.isPlaced = true

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(300, 200))

    expect(playerContainer.placeAt).not.toHaveBeenCalled()
  })

  it('legt Radar und Player bei Resize neu aus', async () => {
    const { container, playerContainer } = createContainer()

    await container.ready

    screen.width = 600
    screen.height = 600
    container.resize()

    expect(pixiMock.Sprite.instances[0]!.setSize).toHaveBeenLastCalledWith(600, 600)

    const viewport = playerContainer.layout.mock.calls.at(-1)?.[0] as MapViewport
    expect(viewport.displayWidth).toBeCloseTo(600)
  })

  it('zerstört die übergebenen Container, das Radar und entlädt die Textur', async () => {
    const { container, calloutContainer, playerContainer } = createContainer()

    await container.ready
    container.destroy()

    expect(playerContainer.destroy).toHaveBeenCalledTimes(1)
    expect(calloutContainer.destroy).toHaveBeenCalledTimes(1)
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
