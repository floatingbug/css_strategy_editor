import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Position } from '../domain/valueObjects/Position'
import type { PlayerPositionUpdatedMessage } from '../application/models/PlayerPositionUpdatedMessage'
import type { StrategyRealtimePort } from '../application/ports/StrategyRealtimePort'

const pixiMock = vi.hoisted(() => {
  const autoDetectRenderer = vi.fn()
  const tickerAdd = vi.fn()
  const tickerStart = vi.fn()
  const tickerStop = vi.fn()
  const tickerDestroy = vi.fn()

  class Ticker {
    static instances: Ticker[] = []

    readonly add = tickerAdd
    readonly start = tickerStart
    readonly stop = tickerStop
    readonly destroy = tickerDestroy

    constructor() {
      Ticker.instances.push(this)
    }
  }

  return {
    autoDetectRenderer,
    Ticker,
    tickerAdd,
    tickerStart,
    tickerStop,
    tickerDestroy,
  }
})

const mapMock = vi.hoisted(() => {
  const resize = vi.fn()
  const destroy = vi.fn()
  const instances: Array<{
    mapId: string
    screen: unknown
    playerContainer: unknown
    ready: Promise<void>
    resize: typeof resize
    destroy: typeof destroy
  }> = []

  const createMapContainer = vi.fn((mapId: string, screen: unknown, playerContainer: unknown) => {
    const instance = {
      mapId,
      screen,
      playerContainer,
      ready: Promise.resolve(),
      resize,
      destroy,
    }

    instances.push(instance)

    return instance
  })

  return { createMapContainer, instances, resize, destroy }
})

const playerContainerMock = vi.hoisted(() => {
  const showPosition = vi.fn()

  class PlayerContainer {
    static instances: PlayerContainer[] = []

    readonly playerController: unknown
    readonly showPosition = showPosition

    constructor(playerController: unknown) {
      this.playerController = playerController
      PlayerContainer.instances.push(this)
    }
  }

  return { PlayerContainer, showPosition }
})

const controllerMock = vi.hoisted(() => {
  const applyPlayerPositionUpdate = vi.fn()
  const applyPlayerMoveRejected = vi.fn()

  class PlayerController {
    static instances: PlayerController[] = []

    readonly options: unknown
    readonly applyPlayerPositionUpdate = applyPlayerPositionUpdate
    readonly applyPlayerMoveRejected = applyPlayerMoveRejected

    constructor(options: unknown) {
      this.options = options
      PlayerController.instances.push(this)
    }
  }

  return { PlayerController, applyPlayerPositionUpdate, applyPlayerMoveRejected }
})

vi.mock('pixi.js', () => ({
  autoDetectRenderer: pixiMock.autoDetectRenderer,
  Ticker: pixiMock.Ticker,
}))
vi.mock('./pixi/containers/createMapContainer', () => ({
  createMapContainer: mapMock.createMapContainer,
}))
vi.mock('./pixi/containers/PlayerContainer', () => ({
  PlayerContainer: playerContainerMock.PlayerContainer,
}))
vi.mock('../interface-adapters/controllers/PlayerController', () => ({
  PlayerController: controllerMock.PlayerController,
}))

import { Editor } from './Editor'

function createRealtime() {
  const updatedListeners = new Set<(message: PlayerPositionUpdatedMessage) => void>()
  const rejectedListeners = new Set<() => void>()

  const realtime: StrategyRealtimePort = {
    connect: vi.fn(),
    disconnect: vi.fn(),
    joinStrategy: vi.fn(),
    leaveStrategy: vi.fn(),
    movePlayer: vi.fn(),
    commitPlayerMove: vi.fn(),
    onPlayerPositionUpdated: vi.fn((listener) => {
      updatedListeners.add(listener)

      return () => {
        updatedListeners.delete(listener)
      }
    }),
    onPlayerMoveRejected: vi.fn((listener) => {
      rejectedListeners.add(listener)

      return () => {
        rejectedListeners.delete(listener)
      }
    }),
    requestPlayerCallout: vi.fn(async () => null),
  }

  return { realtime, updatedListeners, rejectedListeners }
}

function createHost(width = 800, height = 450): HTMLDivElement {
  const host = document.createElement('div')

  Object.defineProperty(host, 'clientWidth', { configurable: true, value: width })
  Object.defineProperty(host, 'clientHeight', { configurable: true, value: height })

  return host
}

function mockRenderer(width = 800, height = 450) {
  const screen = { width, height }
  const canvas = document.createElement('canvas')
  const renderer = {
    screen,
    canvas,
    resize: vi.fn((nextWidth: number, nextHeight: number) => {
      screen.width = nextWidth
      screen.height = nextHeight
    }),
    render: vi.fn(),
    destroy: vi.fn(),
  }

  pixiMock.autoDetectRenderer.mockResolvedValue(renderer)

  return { renderer, screen, canvas }
}

describe('Editor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Ticker.instances = []
    mapMock.instances.length = 0
    playerContainerMock.PlayerContainer.instances = []
    controllerMock.PlayerController.instances = []
  })

  it('erstellt Renderer, Map-Container, Player-Container und Controller', async () => {
    const host = createHost()
    const { renderer, canvas } = mockRenderer()
    const onPlayerPositionChange = vi.fn()
    const { realtime } = createRealtime()
    const editor = new Editor({ onPlayerPositionChange, realtime })

    await editor.init(host)

    const mapContainer = mapMock.instances[0]
    const playerContainer = playerContainerMock.PlayerContainer.instances[0]
    const controller = controllerMock.PlayerController.instances[0]

    expect(pixiMock.autoDetectRenderer).toHaveBeenCalledWith(
      expect.objectContaining({
        width: 800,
        height: 450,
        background: 0x0b1220,
        antialias: true,
        autoDensity: true,
      }),
    )
    expect(host.contains(canvas)).toBe(true)
    expect(canvas.style.display).toBe('block')
    expect(mapContainer?.screen).toBe(renderer.screen)
    expect(mapContainer?.playerContainer).toBe(playerContainer)
    expect(playerContainer?.playerController).toBe(controller)
    expect(controller?.options).toEqual(
      expect.objectContaining({
        onPlayerPositionChange,
        movePlayerUseCase: expect.anything(),
        applyPlayerPositionUpdateUseCase: expect.anything(),
      }),
    )
    expect(mapMock.createMapContainer).toHaveBeenCalledWith(
      'de_mirage',
      renderer.screen,
      playerContainer,
    )
    expect(realtime.connect).toHaveBeenCalledTimes(1)
    expect(mapMock.resize).toHaveBeenCalledTimes(1)
    expect(pixiMock.tickerStart).toHaveBeenCalledTimes(1)
  })

  it('rendert den Map-Container bei jedem Ticker-Tick', async () => {
    const { renderer } = mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())

    const tick = pixiMock.tickerAdd.mock.calls[0]?.[0] as (() => void) | undefined

    expect(tick).toBeDefined()
    tick!()

    expect(renderer.render).toHaveBeenCalledWith(mapMock.instances[0])
  })

  it('initialisiert nur einmal', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())
    await editor.init(createHost())

    expect(pixiMock.autoDetectRenderer).toHaveBeenCalledTimes(1)
    expect(mapMock.instances).toHaveLength(1)
    expect(playerContainerMock.PlayerContainer.instances).toHaveLength(1)
    expect(controllerMock.PlayerController.instances).toHaveLength(1)
  })

  it('verwendet die übergebene Map', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime, mapId: 'de_dust2' })

    await editor.init(createHost())

    expect(mapMock.createMapContainer).toHaveBeenCalledWith(
      'de_dust2',
      expect.anything(),
      expect.anything(),
    )
    expect(mapMock.instances[0]?.mapId).toBe('de_dust2')
  })

  it('übernimmt die Startposition in den Spieler', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const initialPosition = new Position(0.25, 0.75)
    const editor = new Editor({ realtime, initialPosition })

    await editor.init(createHost())

    const options = controllerMock.PlayerController.instances[0]!.options as {
      applyPlayerPositionUpdateUseCase: { player: { position: Position | null } }
    }

    expect(options.applyPlayerPositionUpdateUseCase.player.position).toBe(initialPosition)
  })

  it('fragt den Start-Callout nach dem Laden ab', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const requestPlayerCallout = vi.mocked(realtime.requestPlayerCallout)
    const initialPosition = new Position(0.25, 0.75)
    const onPlayerPositionChange = vi.fn()

    requestPlayerCallout.mockResolvedValue({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })

    const editor = new Editor({
      realtime,
      playerMoveContext: {
        strategyId: 'strategy-1',
        stepId: 'step-1',
        playerId: 'player-1',
      },
      initialPosition,
      onPlayerPositionChange,
    })

    await editor.init(createHost())
    await vi.waitFor(() => {
      expect(onPlayerPositionChange).toHaveBeenCalledTimes(2)
    })

    expect(requestPlayerCallout).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: initialPosition,
    })
    expect(onPlayerPositionChange).toHaveBeenNthCalledWith(1, {
      playerId: 'player-1',
      position: initialPosition,
      callout: null,
      calloutMatchType: null,
    })
    expect(onPlayerPositionChange).toHaveBeenNthCalledWith(2, {
      playerId: 'player-1',
      position: initialPosition,
      callout: 'BombsiteA',
      calloutMatchType: 'exact',
    })
  })

  it('lehnt unbekannte Maps ab', async () => {
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime, mapId: 'de_unknown' })

    await expect(editor.init(createHost())).rejects.toThrow('Unsupported map')
    expect(pixiMock.autoDetectRenderer).not.toHaveBeenCalled()
  })

  it('delegiert Resize an Renderer und Map-Container', async () => {
    const { renderer } = mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    editor.resize(800, 450)

    expect(renderer.resize).not.toHaveBeenCalled()

    await editor.init(createHost())
    editor.resize(600, 500)

    expect(renderer.resize).toHaveBeenCalledWith(600, 500)
    expect(mapMock.resize).toHaveBeenCalledTimes(2)
  })

  it('begrenzt Resize auf die minimale Größe', async () => {
    const { renderer } = mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())
    editor.resize(0, 0)

    expect(renderer.resize).toHaveBeenCalledWith(1, 1)
  })

  it('leitet Server-Nachrichten an Controller und Container weiter', async () => {
    mockRenderer()
    const { realtime, updatedListeners, rejectedListeners } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())

    const playerContainer = playerContainerMock.PlayerContainer.instances[0]!
    const message: PlayerPositionUpdatedMessage = {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: new Position(0.4, 0.6),
      callout: null,
      calloutMatchType: null,
      confirmed: true,
    }
    const change = {
      playerId: 'player-1',
      position: message.position,
      callout: null,
      calloutMatchType: null,
    }

    controllerMock.applyPlayerPositionUpdate.mockReturnValue(change)

    for (const listener of updatedListeners) {
      listener(message)
    }

    expect(controllerMock.applyPlayerPositionUpdate).toHaveBeenCalledWith(message)
    expect(playerContainer.showPosition).toHaveBeenCalledWith(change.position)

    const fallback = new Position(0.1, 0.2)

    controllerMock.applyPlayerMoveRejected.mockReturnValue(fallback)

    for (const listener of rejectedListeners) {
      listener()
    }

    expect(playerContainer.showPosition).toHaveBeenCalledWith(fallback)

    editor.destroy()
  })

  it('zerstört Ticker, Map-Container und Renderer in dieser Reihenfolge', async () => {
    const { renderer } = mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())
    editor.destroy()

    expect(realtime.disconnect).toHaveBeenCalledTimes(1)
    expect(pixiMock.tickerStop).toHaveBeenCalledTimes(1)
    expect(pixiMock.tickerDestroy).toHaveBeenCalledTimes(1)
    expect(mapMock.destroy).toHaveBeenCalledTimes(1)
    expect(renderer.destroy).toHaveBeenCalledWith({ removeView: true })

    const order = [
      pixiMock.tickerStop,
      pixiMock.tickerDestroy,
      mapMock.destroy,
      renderer.destroy,
    ].map((fn) => fn.mock.invocationCallOrder[0]!)

    expect(order).toEqual([...order].sort((first, second) => first - second))
  })
})
