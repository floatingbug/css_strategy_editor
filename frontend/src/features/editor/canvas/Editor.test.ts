import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PlayerPositionUpdatedMessage } from '../application/models/PlayerPositionUpdatedMessage'
import type { BotMoveRejectedMessage } from '../application/models/BotMoveRejectedMessage'
import type { BotPositionUpdatedMessage } from '../application/models/BotPositionUpdatedMessage'
import type { StrategyRealtimePort } from '../application/ports/StrategyRealtimePort'
import { Bot } from '../domain/entities/strategy/Bot'
import { Strategy } from '../domain/entities/strategy/Strategy'
import { Step } from '../domain/entities/strategy/Step'
import { Team } from '../domain/entities/strategy/Team'
import { TeamPlayer } from '../domain/entities/strategy/TeamPlayer'
import { BotPosition } from '../domain/valueObjects/BotPosition'
import { PlayerPosition } from '../domain/valueObjects/PlayerPosition'
import { Position } from '../domain/valueObjects/Position'
import { dust2 } from '../maps/definitions/dust2'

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
  const zoomAt = vi.fn()
  const instances: Array<{
    mapId: string
    screen: unknown
    playersContainer: unknown
    ready: Promise<void>
    resize: typeof resize
    destroy: typeof destroy
    zoomAt: typeof zoomAt
  }> = []

  const createMapContainer = vi.fn((mapId: string, screen: unknown, playersContainer: unknown) => {
    const instance = {
      mapId,
      screen,
      playersContainer,
      ready: Promise.resolve(),
      resize,
      destroy,
      zoomAt,
    }

    instances.push(instance)

    return instance
  })

  return { createMapContainer, instances, resize, destroy, zoomAt }
})

const playersContainerMock = vi.hoisted(() => {
  const applyPositionUpdate = vi.fn()
  const applyMoveRejected = vi.fn()
  const emitInitialPositions = vi.fn()
  const requestInitialCallouts = vi.fn()
  const setPlayerColor = vi.fn()
  const applyStep = vi.fn()

  class PlayersContainer {
    static instances: PlayersContainer[] = []

    readonly options: unknown
    readonly applyPositionUpdate = applyPositionUpdate
    readonly applyMoveRejected = applyMoveRejected
    readonly emitInitialPositions = emitInitialPositions
    readonly requestInitialCallouts = requestInitialCallouts
    readonly setPlayerColor = setPlayerColor
    readonly applyStep = applyStep

    constructor(options: unknown) {
      this.options = options
      PlayersContainer.instances.push(this)
    }
  }

  return {
    PlayersContainer,
    applyPositionUpdate,
    applyMoveRejected,
    emitInitialPositions,
    requestInitialCallouts,
    setPlayerColor,
    applyStep,
  }
})

const botsContainerMock = vi.hoisted(() => {
  const applyStep = vi.fn()
  const applyPositionUpdate = vi.fn()
  const applyMoveRejected = vi.fn()
  const emitInitialPositions = vi.fn()
  const requestInitialCallouts = vi.fn()
  const layout = vi.fn()
  const destroy = vi.fn()

  class BotsContainer {
    static instances: BotsContainer[] = []

    readonly options: unknown
    readonly applyStep = applyStep
    readonly applyPositionUpdate = applyPositionUpdate
    readonly applyMoveRejected = applyMoveRejected
    readonly emitInitialPositions = emitInitialPositions
    readonly requestInitialCallouts = requestInitialCallouts
    readonly layout = layout
    readonly destroy = destroy

    constructor(options: unknown) {
      this.options = options
      BotsContainer.instances.push(this)
    }
  }

  return {
    BotsContainer,
    applyStep,
    applyPositionUpdate,
    applyMoveRejected,
    emitInitialPositions,
    requestInitialCallouts,
    layout,
    destroy,
  }
})

vi.mock('pixi.js', () => ({
  autoDetectRenderer: pixiMock.autoDetectRenderer,
  Ticker: pixiMock.Ticker,
}))
vi.mock('./pixi/containers/createMapContainer', () => ({
  createMapContainer: mapMock.createMapContainer,
}))
vi.mock('./pixi/containers/PlayersContainer', () => ({
  PlayersContainer: playersContainerMock.PlayersContainer,
}))
vi.mock('./pixi/containers/BotsContainer', () => ({
  BotsContainer: botsContainerMock.BotsContainer,
}))

import { Editor } from './Editor'

function createRealtime() {
  const updatedListeners = new Set<(message: PlayerPositionUpdatedMessage) => void>()
  const rejectedListeners = new Set<() => void>()
  const strategyListeners = new Set<(strategyId: string) => void>()
  const botUpdatedListeners = new Set<(message: BotPositionUpdatedMessage) => void>()
  const botRejectedListeners = new Set<(message: BotMoveRejectedMessage) => void>()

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
    onStrategyUpdated: vi.fn((listener) => {
      strategyListeners.add(listener)

      return () => {
        strategyListeners.delete(listener)
      }
    }),
    requestPlayerCallout: vi.fn(async () => null),
    moveBot: vi.fn(),
    commitBotMove: vi.fn(),
    requestBotCallout: vi.fn(async () => null),
    onBotPositionUpdated: vi.fn((listener) => {
      botUpdatedListeners.add(listener)

      return () => {
        botUpdatedListeners.delete(listener)
      }
    }),
    onBotMoveRejected: vi.fn((listener) => {
      botRejectedListeners.add(listener)

      return () => {
        botRejectedListeners.delete(listener)
      }
    }),
  }

  return {
    realtime,
    updatedListeners,
    rejectedListeners,
    strategyListeners,
    botUpdatedListeners,
    botRejectedListeners,
  }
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

function strategyEntity({
  mapId = 'de_dust2',
  bots = [],
  steps = [
    new Step('step-1', 'Setup', 1, [
      new PlayerPosition('player-1', new Position(0.25, 0.75)),
      new PlayerPosition('player-2', new Position(0.8, 0.2)),
    ]),
  ],
  players = [new TeamPlayer('player-1', 'Entry'), new TeamPlayer('player-2', 'Support')],
}: {
  mapId?: string
  bots?: Bot[]
  steps?: Step[]
  players?: TeamPlayer[]
} = {}): Strategy {
  return new Strategy(
    'strategy-1',
    'Dust2 Execute',
    mapId,
    new Team('team-1', 'T', players),
    bots,
    steps,
    '2026-12-12T10:00:00.000Z',
    '2026-12-12T10:00:00.000Z',
    1,
  )
}

describe('Editor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Ticker.instances = []
    mapMock.instances.length = 0
    playersContainerMock.PlayersContainer.instances = []
    botsContainerMock.BotsContainer.instances = []
  })

  it('erstellt Renderer, Map-Container, Players-Container und Offline-Spieler', async () => {
    const host = createHost()
    const { renderer, canvas } = mockRenderer()
    const onPlayerPositionChange = vi.fn()
    const onPlayerSelect = vi.fn()
    const { realtime } = createRealtime()
    const editor = new Editor({ onPlayerPositionChange, onPlayerSelect, realtime })

    await editor.init(host)

    const mapContainer = mapMock.instances[0]
    const playersContainer = playersContainerMock.PlayersContainer.instances[0]
    const options = playersContainer?.options as {
      players: Array<{ id: string; name: string; position: Position | null }>
      onPlayerPositionChange: (change: unknown) => void
      onPlayerSelect: (playerId: string) => void
    }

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
    expect(mapContainer?.playersContainer).toBe(playersContainer)
    expect(options.players).toHaveLength(1)
    expect(options.players[0]?.id).toBe('player-1')
    expect(options.players[0]?.name).toBe('')
    expect(options.players[0]?.position).toBeNull()
    expect(mapMock.createMapContainer).toHaveBeenCalledWith(
      'de_mirage',
      renderer.screen,
      playersContainer,
      botsContainerMock.BotsContainer.instances[0],
    )
    expect(realtime.connect).toHaveBeenCalledTimes(1)
    expect(playersContainerMock.emitInitialPositions).toHaveBeenCalledTimes(1)
    expect(playersContainerMock.requestInitialCallouts).toHaveBeenCalledTimes(1)
    expect(mapMock.resize).toHaveBeenCalledTimes(1)
    expect(pixiMock.tickerStart).toHaveBeenCalledTimes(1)

    options.onPlayerPositionChange({ playerId: 'player-1' })
    expect(onPlayerPositionChange).toHaveBeenCalledWith({ playerId: 'player-1' })

    options.onPlayerSelect('player-1')
    expect(onPlayerSelect).toHaveBeenCalledWith('player-1')
  })

  it('erzeugt alle Team-Spieler aus der Strategy', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const strategy = strategyEntity()
    const editor = new Editor({ strategy, realtime })

    await editor.init(createHost())

    const options = playersContainerMock.PlayersContainer.instances[0]!.options as {
      players: Array<{ id: string; name: string; position: Position | null }>
    }

    expect(options.players).toHaveLength(2)
    expect(options.players[0]?.id).toBe('player-1')
    expect(options.players[0]?.name).toBe('Entry')
    expect(options.players[0]?.position?.x).toBeCloseTo(0.25)
    expect(options.players[0]?.position?.y).toBeCloseTo(0.75)
    expect(options.players[1]?.id).toBe('player-2')
    expect(options.players[1]?.name).toBe('Support')
    expect(options.players[1]?.position?.x).toBeCloseTo(0.8)
    expect(options.players[1]?.position?.y).toBeCloseTo(0.2)
    expect(mapMock.createMapContainer).toHaveBeenCalledWith(
      'de_dust2',
      expect.anything(),
      expect.anything(),
      expect.anything(),
    )
  })

  it('setzt die Spielerfarbe über den Players-Container', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const strategy = strategyEntity()
    const editor = new Editor({ strategy, realtime })

    await editor.init(createHost())

    editor.setPlayerColor('player-1', '#38bdf8')

    expect(playersContainerMock.setPlayerColor).toHaveBeenCalledWith('player-1', '#38bdf8')
  })

  it('zeigt beim Step-Wechsel die Positionen des neuen Schritts', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const strategy = strategyEntity()
    const editor = new Editor({ strategy, realtime })
    const step = new Step(
      'step-2',
      'Execute',
      2,
      [new PlayerPosition('player-1', new Position(0.4, 0.6))],
      [new BotPosition('bot-1', new Position(0.3, 0.3))],
    )

    await editor.init(createHost())
    vi.clearAllMocks()

    editor.setStep(step)

    expect(playersContainerMock.applyStep).toHaveBeenCalledWith(step, dust2.spawnPoints.T)
    expect(playersContainerMock.emitInitialPositions).toHaveBeenCalledTimes(1)
    expect(playersContainerMock.requestInitialCallouts).toHaveBeenCalledTimes(1)
    expect(botsContainerMock.applyStep).toHaveBeenCalledWith(step, dust2.spawnPoints.CT)
  })

  it('erzeugt Bot-Container aus der Strategy und meldet Bot-Änderungen', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const onBotPositionChange = vi.fn()
    const strategy = strategyEntity({ bots: [new Bot('bot-1', 'Enemy 1')] })
    const editor = new Editor({ strategy, realtime, onBotPositionChange })

    await editor.init(createHost())

    const options = botsContainerMock.BotsContainer.instances[0]!.options as {
      bots: Array<{ id: string; name: string }>
      moveBotUseCase: unknown
      applyBotPositionUpdateUseCase: unknown
      requestBotCalloutUseCase: unknown
      onBotPositionChange: (change: unknown) => void
    }

    expect(options.bots).toHaveLength(1)
    expect(options.bots[0]?.id).toBe('bot-1')
    expect(options.bots[0]?.name).toBe('Enemy 1')
    expect(options.moveBotUseCase).toBeDefined()
    expect(options.applyBotPositionUpdateUseCase).toBeDefined()
    expect(options.requestBotCalloutUseCase).toBeDefined()
    expect(botsContainerMock.applyStep).toHaveBeenCalledWith(
      strategy.firstStep,
      dust2.spawnPoints.CT,
    )
    expect(botsContainerMock.emitInitialPositions).toHaveBeenCalledTimes(1)
    expect(botsContainerMock.requestInitialCallouts).toHaveBeenCalledTimes(1)

    options.onBotPositionChange({ botId: 'bot-1' })
    expect(onBotPositionChange).toHaveBeenCalledWith({ botId: 'bot-1' })
  })

  it('leitet Bot-Positionsmeldungen an den Bots-Container weiter', async () => {
    mockRenderer()
    const { realtime, botUpdatedListeners, botRejectedListeners } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())

    for (const listener of botUpdatedListeners) {
      listener({
        strategyId: 'strategy-1',
        stepId: 'step-1',
        botId: 'bot-1',
        position: new Position(0.3, 0.4),
        callout: null,
        calloutMatchType: null,
        confirmed: true,
      })
    }

    expect(botsContainerMock.applyPositionUpdate).toHaveBeenCalledTimes(1)

    for (const listener of botRejectedListeners) {
      listener({
        strategyId: 'strategy-1',
        stepId: 'step-1',
        botId: 'bot-1',
        position: null,
        reason: 'invalid',
      })
    }

    expect(botsContainerMock.applyMoveRejected).toHaveBeenCalledTimes(1)

    editor.destroy()

    expect(botUpdatedListeners.size).toBe(0)
    expect(botRejectedListeners.size).toBe(0)
  })

  it('meldet Strategieänderungen aus dem Realtime-Port', async () => {
    mockRenderer()
    const { realtime, strategyListeners } = createRealtime()
    const onStrategyUpdated = vi.fn()
    const editor = new Editor({ realtime, onStrategyUpdated })

    await editor.init(createHost())

    for (const listener of strategyListeners) {
      listener('strategy-1')
    }

    expect(onStrategyUpdated).toHaveBeenCalledWith('strategy-1')

    editor.destroy()

    expect(strategyListeners.size).toBe(0)
  })

  it('platziert Spieler ohne Position auf den Spawn-Punkten der Seite', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const strategy = strategyEntity({
      steps: [
        new Step('step-1', 'Setup', 0, [
          new PlayerPosition('player-1', null),
          new PlayerPosition('player-2', new Position(0.8, 0.2)),
        ]),
      ],
    })
    const editor = new Editor({ strategy, realtime })

    await editor.init(createHost())

    const options = playersContainerMock.PlayersContainer.instances[0]!.options as {
      players: Array<{ id: string; position: Position | null }>
    }
    const spawn = dust2.spawnPoints.T[0]!

    expect(options.players[0]?.id).toBe('player-1')
    expect(options.players[0]?.position?.x).toBeCloseTo(spawn.x)
    expect(options.players[0]?.position?.y).toBeCloseTo(spawn.y)
    expect(options.players[1]?.position?.x).toBeCloseTo(0.8)
    expect(options.players[1]?.position?.y).toBeCloseTo(0.2)
  })

  it('erzeugt keine Spieler, wenn kein Step vorhanden ist', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ strategy: strategyEntity({ steps: [] }), realtime })

    await editor.init(createHost())

    const options = playersContainerMock.PlayersContainer.instances[0]!.options as {
      players: unknown[]
    }

    expect(options.players).toEqual([])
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
    expect(playersContainerMock.PlayersContainer.instances).toHaveLength(1)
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
      expect.anything(),
    )
    expect(mapMock.instances[0]?.mapId).toBe('de_dust2')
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

  it('leitet Mausrad-Zoom an den Map-Container weiter und verhindert das Scrollen', async () => {
    const { canvas } = mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())

    const event = new WheelEvent('wheel', {
      deltaY: -120,
      clientX: 200,
      clientY: 150,
      cancelable: true,
    })

    canvas.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(mapMock.zoomAt).toHaveBeenCalledWith({ x: 200, y: 150 }, -120)
  })

  it('rechnet Zeilen-Deltas des Mausrads in Pixel um', async () => {
    const { canvas } = mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())

    canvas.dispatchEvent(
      new WheelEvent('wheel', {
        deltaY: -3,
        deltaMode: 1,
        clientX: 400,
        clientY: 225,
        cancelable: true,
      }),
    )

    expect(mapMock.zoomAt).toHaveBeenCalledWith({ x: 400, y: 225 }, -48)
  })

  it('entfernt den Mausrad-Listener beim Destroy', async () => {
    const { canvas } = mockRenderer()
    const { realtime } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())
    editor.destroy()

    canvas.dispatchEvent(
      new WheelEvent('wheel', { deltaY: -120, clientX: 200, clientY: 150, cancelable: true }),
    )

    expect(mapMock.zoomAt).not.toHaveBeenCalled()
  })

  it('leitet Server-Nachrichten an den PlayersContainer weiter', async () => {
    mockRenderer()
    const { realtime, updatedListeners, rejectedListeners } = createRealtime()
    const editor = new Editor({ realtime })

    await editor.init(createHost())

    const message: PlayerPositionUpdatedMessage = {
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: new Position(0.4, 0.6),
      callout: null,
      calloutMatchType: null,
      confirmed: true,
    }

    for (const listener of updatedListeners) {
      listener(message)
    }

    expect(playersContainerMock.applyPositionUpdate).toHaveBeenCalledWith(message)

    for (const listener of rejectedListeners) {
      listener()
    }

    expect(playersContainerMock.applyMoveRejected).toHaveBeenCalledTimes(1)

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

  it('ignoriert Spieleränderungen nach dem Destroy', async () => {
    mockRenderer()
    const { realtime } = createRealtime()
    const onPlayerPositionChange = vi.fn()
    const editor = new Editor({ realtime, onPlayerPositionChange })

    await editor.init(createHost())
    editor.destroy()

    const options = playersContainerMock.PlayersContainer.instances[0]!.options as {
      onPlayerPositionChange: (change: unknown) => void
    }

    options.onPlayerPositionChange({ playerId: 'player-1' })

    expect(onPlayerPositionChange).not.toHaveBeenCalled()
  })
})
