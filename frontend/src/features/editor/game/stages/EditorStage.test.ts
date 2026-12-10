import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FederatedPointerEvent } from 'pixi.js'

import type { MapDefinition } from '../../domain/models/MapDefinition'
import type { MapController } from '../../interface-adapters/controllers/MapController'
import type { PixiApp } from '../pixi/PixiApp'

const pixiMock = vi.hoisted(() => {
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

  return { Container }
})

const mapMock = vi.hoisted(() => {
  const mount = vi.fn()
  const layout = vi.fn()
  const destroy = vi.fn()

  class MapContainer {
    static instances: MapContainer[] = []

    readonly imagePath: string
    readonly mount = mount
    readonly layout = layout
    readonly destroy = destroy

    constructor(imagePath: string) {
      this.imagePath = imagePath
      MapContainer.instances.push(this)
    }
  }

  return { MapContainer, mount, layout, destroy }
})

const calloutMock = vi.hoisted(() => {
  const destroy = vi.fn()

  class CalloutContainer {
    static instances: CalloutContainer[] = []

    readonly areas: unknown
    readonly destroy = destroy

    constructor(areas: unknown) {
      this.areas = areas
      CalloutContainer.instances.push(this)
    }
  }

  return { CalloutContainer, destroy }
})

const playerMock = vi.hoisted(() => {
  const render = vi.fn()
  const layout = vi.fn()
  const destroy = vi.fn()

  class PlayerContainer {
    static instances: PlayerContainer[] = []

    readonly render = render
    readonly layout = layout
    readonly destroy = destroy

    constructor() {
      PlayerContainer.instances.push(this)
    }
  }

  return { PlayerContainer, render, layout, destroy }
})

vi.mock('pixi.js', () => ({ Container: pixiMock.Container }))
vi.mock('../containers/MapContainer', () => ({ MapContainer: mapMock.MapContainer }))
vi.mock('../containers/CalloutContainer', () => ({
  CalloutContainer: calloutMock.CalloutContainer,
}))
vi.mock('../containers/PlayerContainer', () => ({ PlayerContainer: playerMock.PlayerContainer }))

import { Player } from '../../domain/entities/Player'
import { Position } from '../../domain/valueObjects/Position'
import { EditorStage } from './EditorStage'

const map: MapDefinition = {
  id: 'de_mirage',
  name: 'Mirage',
  imagePath: '/maps/de_mirage.png',
  width: 2048,
  height: 2048,
  silhouette: { polygons: [] },
  areas: [],
}

function createApp(width: number, height: number) {
  const screen = { width, height }
  const app = { screen } as unknown as PixiApp

  return { app, screen }
}

function pointerEvent(x: number, y: number, button = 0): FederatedPointerEvent {
  return {
    global: { x, y },
    button,
    stopPropagation: vi.fn(),
  } as unknown as FederatedPointerEvent
}

describe('EditorStage', () => {
  const mapController = {
    handlePointerDown: vi.fn(),
    handlePointerMove: vi.fn(),
    handlePointerUp: vi.fn(),
  } as unknown as MapController

  function stage(width = 800, height = 450) {
    const { app, screen } = createApp(width, height)
    const editorStage = new EditorStage(app, map, mapController)

    return { editorStage, screen }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Container.instances = []
    mapMock.MapContainer.instances = []
    calloutMock.CalloutContainer.instances = []
    playerMock.PlayerContainer.instances = []
    mapMock.mount.mockResolvedValue(undefined)
  })

  it('erstellt Map-, Callout- und Player-Container und fügt sie hinzu', () => {
    const { editorStage } = stage()

    const mapContainer = mapMock.MapContainer.instances[0]!
    const calloutContainer = calloutMock.CalloutContainer.instances[0]!
    const playerContainer = playerMock.PlayerContainer.instances[0]!

    expect(mapContainer.imagePath).toBe('/maps/de_mirage.png')
    expect(calloutContainer.areas).toBe(map.areas)
    expect(editorStage.children).toEqual([mapContainer, calloutContainer, playerContainer])
  })

  it('mountet die Map, berechnet den Viewport und registriert die Pointer-Events', async () => {
    const { editorStage, screen } = stage()

    await editorStage.mount()

    const container = pixiMock.Container.instances[0]!

    expect(mapMock.mount).toHaveBeenCalledTimes(1)
    expect(mapMock.layout).toHaveBeenCalledWith(editorStage.viewport)
    expect(container.eventMode).toBe('static')
    expect(container.hitArea).toBe(screen)
    expect(container.handlers.has('pointerdown')).toBe(true)
    expect(container.handlers.has('pointermove')).toBe(true)
    expect(container.handlers.has('pointerup')).toBe(true)
    expect(container.handlers.has('pointerupoutside')).toBe(true)
    expect(editorStage.viewport.displayWidth).toBeCloseTo(450)
    expect(editorStage.viewport.displayHeight).toBeCloseTo(450)
  })

  it('mountet die Map nur einmal', async () => {
    const { editorStage } = stage()

    await editorStage.mount()
    await editorStage.mount()

    expect(mapMock.mount).toHaveBeenCalledTimes(1)
  })

  it('leitet Klickkoordinaten an den MapController weiter', async () => {
    const { editorStage } = stage()

    await editorStage.mount()

    const handlers = pixiMock.Container.instances[0]!.handlers

    handlers.get('pointerdown')!(pointerEvent(400, 225))

    expect(mapController.handlePointerDown).toHaveBeenCalledWith({ x: 400, y: 225 }, 0)
  })

  it('leitet Drag-Koordinaten und Pointerup weiter', async () => {
    const { editorStage } = stage()

    await editorStage.mount()

    const handlers = pixiMock.Container.instances[0]!.handlers

    handlers.get('pointermove')!(pointerEvent(450, 250))
    handlers.get('pointerup')!(pointerEvent(450, 250))

    expect(mapController.handlePointerMove).toHaveBeenCalledWith({ x: 450, y: 250 })
    expect(mapController.handlePointerUp).toHaveBeenCalledTimes(1)
  })

  it('ignoriert andere Maustasten', async () => {
    const { editorStage } = stage()

    await editorStage.mount()

    const handlers = pixiMock.Container.instances[0]!.handlers

    handlers.get('pointerdown')!(pointerEvent(400, 225, 2))

    expect(mapController.handlePointerDown).not.toHaveBeenCalled()
  })

  it('berechnet Position und Größe bei Resize neu', async () => {
    const { editorStage, screen } = stage()

    await editorStage.mount()

    screen.width = 600
    screen.height = 600
    editorStage.resize()

    expect(mapMock.layout).toHaveBeenLastCalledWith(editorStage.viewport)
    expect(playerMock.layout).toHaveBeenLastCalledWith(editorStage.viewport)
    expect(editorStage.viewport.offsetX).toBeCloseTo(0)
    expect(editorStage.viewport.offsetY).toBeCloseTo(0)
  })

  it('aktualisiert den Player-Container bei Zustandsänderungen', async () => {
    const { editorStage } = stage()

    await editorStage.mount()

    const player = new Player('p', 'de_test', new Position(0.5, 0.5))

    editorStage.renderPlayerState({ player, area: null, matchType: 'exact' })

    expect(playerMock.render).toHaveBeenCalledWith(player.position, editorStage.viewport)
  })

  it('entfernt die Events und zerstört alle Container beim Aufräumen', async () => {
    const { editorStage } = stage()

    await editorStage.mount()

    const container = pixiMock.Container.instances[0]!

    editorStage.destroy()

    expect(container.handlers.size).toBe(0)
    expect(mapController.handlePointerUp).toHaveBeenCalledTimes(1)
    expect(mapMock.destroy).toHaveBeenCalledTimes(1)
    expect(calloutMock.destroy).toHaveBeenCalledTimes(1)
    expect(playerMock.destroy).toHaveBeenCalledTimes(1)
    expect(container.destroyCalls).toBe(1)
  })

  it('registriert nach einem Destroy während des Ladens keine Events', async () => {
    let resolveMount: () => void = () => {}

    mapMock.mount.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveMount = resolve
      }),
    )

    const { editorStage } = stage()
    const mounting = editorStage.mount()

    editorStage.destroy()
    resolveMount()
    await mounting

    const container = pixiMock.Container.instances[0]!

    expect(container.handlers.size).toBe(0)
    expect(container.eventMode).toBe('passive')
    expect(mapMock.layout).not.toHaveBeenCalled()
    expect(mapMock.destroy).toHaveBeenCalledTimes(1)
    expect(playerMock.destroy).toHaveBeenCalledTimes(1)
    expect(calloutMock.destroy).toHaveBeenCalledTimes(1)
  })

  it('mountet nach einem vorherigen Destroy nichts mehr', async () => {
    const { editorStage } = stage()

    editorStage.destroy()
    await editorStage.mount()

    expect(mapMock.mount).not.toHaveBeenCalled()
    expect(mapMock.destroy).toHaveBeenCalledTimes(1)
  })
})
