import { autoDetectRenderer, Ticker } from 'pixi.js'
import type { Renderer } from 'pixi.js'

import { getAccessToken, refreshAccessToken } from '@/shared/api/authSession'
import { baseUrl } from '@/shared/api/baseUrl'

import type { BotPositionChange } from '../application/models/BotPositionChange'
import type { PlayerPositionChange } from '../application/models/PlayerPositionChange'
import type { StrategyRealtimePort } from '../application/ports/StrategyRealtimePort'
import { ApplyBotPositionUpdateUseCase } from '../application/useCases/ApplyBotPositionUpdateUseCase'
import { ApplyPlayerPositionUpdateUseCase } from '../application/useCases/ApplyPlayerPositionUpdateUseCase'
import { MoveBotUseCase } from '../application/useCases/MoveBotUseCase'
import { MovePlayerUseCase } from '../application/useCases/MovePlayerUseCase'
import { PlacePlayersAtSpawnUseCase } from '../application/useCases/PlacePlayersAtSpawnUseCase'
import { RequestBotCalloutUseCase } from '../application/useCases/RequestBotCalloutUseCase'
import { RequestPlayerCalloutUseCase } from '../application/useCases/RequestPlayerCalloutUseCase'
import type { Strategy } from '../domain/entities/strategy/Strategy'
import type { Step } from '../domain/entities/strategy/Step'
import { Player } from '../domain/entities/player/Player'
import type { Position } from '../domain/valueObjects/Position'
import { OfflineStrategyRealtimeAdapter } from '../interface-adapters/gateways/OfflineStrategyRealtimeAdapter'
import { SocketStrategyRealtimeAdapter } from '../interface-adapters/gateways/SocketStrategyRealtimeAdapter'
import { SocketClient } from '../interface-adapters/socketio/SocketClient'
import { SocketConnection } from '../interface-adapters/socketio/SocketConnection'
import { getMapDefinition, DEFAULT_MAP_ID } from '../maps/definitions'
import { BotsContainer } from './pixi/containers/BotsContainer'
import { createMapContainer } from './pixi/containers/createMapContainer'
import type { MapViewportPoint } from './pixi/MapViewport'
import type { MapContainer } from './pixi/containers/MapContainer'
import { PlayersContainer } from './pixi/containers/PlayersContainer'

export type { BotPositionChange, PlayerPositionChange }

export const OFFLINE_PLAYER_ID = 'player-1'
const OFFLINE_STRATEGY_ID = 'offline'
const OFFLINE_STEP_ID = 'offline'
const BACKGROUND_COLOR = 0x0b1220
const MIN_SIZE = 1
const WHEEL_LINE_HEIGHT = 16

export interface EditorOptions {
  readonly strategy?: Strategy
  readonly mapId?: string
  readonly initialPosition?: Position | null
  readonly realtime?: StrategyRealtimePort
  readonly socketUrl?: string
  readonly onPlayerPositionChange?: (change: PlayerPositionChange) => void
  readonly onBotPositionChange?: (change: BotPositionChange) => void
  readonly onPlayerSelect?: (playerId: string) => void
  readonly onStrategyUpdated?: (strategyId: string) => void
}

// Pixi needs positive dimensions; fall back to 1px for hidden hosts.
function measure(host: HTMLElement): { width: number; height: number } {
  return {
    width: Math.max(host.clientWidth, MIN_SIZE),
    height: Math.max(host.clientHeight, MIN_SIZE),
  }
}

function normalizeWheelDelta(event: WheelEvent, viewportHeight: number): number {
  if (event.deltaMode === 1) {
    return event.deltaY * WHEEL_LINE_HEIGHT
  }

  if (event.deltaMode === 2) {
    return event.deltaY * viewportHeight
  }

  return event.deltaY
}

function toViewportPoint(
  canvas: HTMLCanvasElement,
  screen: { readonly width: number; readonly height: number },
  event: WheelEvent,
): MapViewportPoint {
  const rect = canvas.getBoundingClientRect()
  const width = rect.width || canvas.clientWidth || screen.width
  const height = rect.height || canvas.clientHeight || screen.height

  return {
    x: ((event.clientX - rect.left) * screen.width) / width,
    y: ((event.clientY - rect.top) * screen.height) / height,
  }
}

/**
 * Composition root for the map canvas: creates the renderer, the map container,
 * the realtime port and all player controllers, and owns their lifecycle.
 */
export class Editor {
  private readonly onPlayerPositionChange: (change: PlayerPositionChange) => void
  private renderer: Renderer | null = null
  private ticker: Ticker | null = null
  private mapContainer: MapContainer | null = null
  private playersContainer: PlayersContainer | null = null
  private botsContainer: BotsContainer | null = null
  private realtime: StrategyRealtimePort | null = null
  private movePlayerUseCase: MovePlayerUseCase | null = null
  private applyPlayerPositionUpdateUseCase: ApplyPlayerPositionUpdateUseCase | null = null
  private requestPlayerCalloutUseCase: RequestPlayerCalloutUseCase | null = null
  private moveBotUseCase: MoveBotUseCase | null = null
  private applyBotPositionUpdateUseCase: ApplyBotPositionUpdateUseCase | null = null
  private requestBotCalloutUseCase: RequestBotCalloutUseCase | null = null
  private unsubscribePositionUpdate: (() => void) | null = null
  private unsubscribePositionRejected: (() => void) | null = null
  private unsubscribeBotPositionUpdate: (() => void) | null = null
  private unsubscribeBotMoveRejected: (() => void) | null = null
  private unsubscribeStrategyUpdated: (() => void) | null = null
  private removeWheelListener: (() => void) | null = null
  private spawnPoints: readonly Position[] = []
  private botSpawnPoints: readonly Position[] = []
  private destroyed = false

  constructor(private readonly options: EditorOptions = {}) {
    this.onPlayerPositionChange = options.onPlayerPositionChange ?? (() => undefined)
  }

  async init(host: HTMLElement): Promise<void> {
    // Guard against double initialization.
    if (this.mapContainer) {
      return
    }

    this.destroyed = false

    const strategy = this.options.strategy
    const mapId = strategy?.mapId ?? this.options.mapId ?? DEFAULT_MAP_ID

    const mapDefinition = getMapDefinition(mapId)

    if (!mapDefinition) {
      throw new Error(`Unsupported map: ${mapId}`)
    }

    // Create the renderer at the host element's size.
    const { width, height } = measure(host)
    const renderer = await autoDetectRenderer({
      width,
      height,
      background: BACKGROUND_COLOR,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
    })

    // Mount the canvas and keep the renderer for later resize/destroy calls.
    renderer.canvas.style.display = 'block'
    host.appendChild(renderer.canvas)
    this.renderer = renderer

    const strategyId = strategy?.id ?? OFFLINE_STRATEGY_ID
    const step = strategy?.firstStep ?? null
    const stepId = step?.id ?? OFFLINE_STEP_ID
    const players = strategy
      ? this.createStrategyPlayers(strategy, step, mapId)
      : [new Player(OFFLINE_PLAYER_ID, '', mapId, this.options.initialPosition ?? null)]

    if (strategy) {
      this.spawnPoints = mapDefinition.spawnPoints[strategy.team.side]
      // Bots sind Platzhalter für Gegner und starten auf der anderen Seite.
      this.botSpawnPoints = mapDefinition.spawnPoints[strategy.team.side === 'T' ? 'CT' : 'T']

      new PlacePlayersAtSpawnUseCase().execute(players, this.spawnPoints)
    }

    const realtime = this.options.realtime ?? this.createRealtime(strategy)

    // Shared use cases for all players.
    const movePlayerUseCase = new MovePlayerUseCase(realtime, strategyId, stepId)
    const applyPlayerPositionUpdateUseCase = new ApplyPlayerPositionUpdateUseCase(
      strategyId,
      stepId,
    )
    const requestPlayerCalloutUseCase = new RequestPlayerCalloutUseCase(
      realtime,
      strategyId,
      stepId,
    )

    this.movePlayerUseCase = movePlayerUseCase
    this.applyPlayerPositionUpdateUseCase = applyPlayerPositionUpdateUseCase
    this.requestPlayerCalloutUseCase = requestPlayerCalloutUseCase

    // The players container creates one controller and one Pixi container per player.
    const playersContainer = new PlayersContainer({
      players,
      movePlayerUseCase,
      applyPlayerPositionUpdateUseCase,
      requestPlayerCalloutUseCase,
      onPlayerPositionChange: (change) => {
        if (!this.destroyed) {
          this.onPlayerPositionChange(change)
        }
      },
      onPlayerSelect: (playerId) => {
        if (!this.destroyed) {
          this.options.onPlayerSelect?.(playerId)
        }
      },
    })

    this.realtime = realtime
    this.playersContainer = playersContainer

    // Bot-Marker teilen sich dieselben Realtime-Ports wie die Spieler.
    const moveBotUseCase = new MoveBotUseCase(realtime, strategyId, stepId)
    const applyBotPositionUpdateUseCase = new ApplyBotPositionUpdateUseCase(strategyId, stepId)
    const requestBotCalloutUseCase = new RequestBotCalloutUseCase(realtime, strategyId, stepId)

    this.moveBotUseCase = moveBotUseCase
    this.applyBotPositionUpdateUseCase = applyBotPositionUpdateUseCase
    this.requestBotCalloutUseCase = requestBotCalloutUseCase

    const botsContainer = new BotsContainer({
      bots: strategy?.bots ?? [],
      moveBotUseCase,
      applyBotPositionUpdateUseCase,
      requestBotCalloutUseCase,
      onBotPositionChange: (change) => {
        if (!this.destroyed) {
          this.options.onBotPositionChange?.(change)
        }
      },
    })

    botsContainer.applyStep(step, this.botSpawnPoints)
    this.botsContainer = botsContainer

    this.unsubscribePositionUpdate = realtime.onPlayerPositionUpdated((message) => {
      playersContainer.applyPositionUpdate(message)
    })
    this.unsubscribePositionRejected = realtime.onPlayerMoveRejected((message) => {
      playersContainer.applyMoveRejected(message)
    })
    this.unsubscribeBotPositionUpdate = realtime.onBotPositionUpdated((message) => {
      botsContainer.applyPositionUpdate(message)
    })
    this.unsubscribeBotMoveRejected = realtime.onBotMoveRejected((message) => {
      botsContainer.applyMoveRejected(message)
    })
    this.unsubscribeStrategyUpdated = realtime.onStrategyUpdated((strategyId) => {
      if (!this.destroyed) {
        this.options.onStrategyUpdated?.(strategyId)
      }
    })
    realtime.connect()

    playersContainer.emitInitialPositions()
    playersContainer.requestInitialCallouts()
    botsContainer.emitInitialPositions()
    botsContainer.requestInitialCallouts()

    // The map container is the main stage and receives the players container.
    const mapContainer = createMapContainer(mapId, renderer.screen, playersContainer, botsContainer)

    if (!mapContainer) {
      throw new Error(`Unsupported map: ${mapId}`)
    }

    this.mapContainer = mapContainer

    // Wait for the radar texture, then lay out the scene for the current screen.
    await mapContainer.ready

    if (this.destroyed) {
      return
    }

    mapContainer.resize()

    const canvas = renderer.canvas
    const handleWheel = (event: WheelEvent): void => {
      const currentMapContainer = this.mapContainer

      if (!currentMapContainer) {
        return
      }

      event.preventDefault()
      currentMapContainer.zoomAt(
        toViewportPoint(canvas, renderer.screen, event),
        normalizeWheelDelta(event, renderer.screen.height),
      )
    }

    canvas.addEventListener('wheel', handleWheel, { passive: false })
    this.removeWheelListener = () => {
      canvas.removeEventListener('wheel', handleWheel)
    }

    // Render the map container on every ticker tick.
    const ticker = new Ticker()

    ticker.add(() => {
      if (this.mapContainer) {
        this.renderer?.render(this.mapContainer)
      }
    })
    ticker.start()
    this.ticker = ticker
  }

  resize(width: number, height: number): void {
    if (!this.renderer) {
      return
    }

    // Update the renderer first; the map container then reads renderer.screen.
    this.renderer.resize(Math.max(width, MIN_SIZE), Math.max(height, MIN_SIZE))
    this.mapContainer?.resize()
  }

  setPlayerColor(playerId: string, color: string): void {
    this.playersContainer?.setPlayerColor(playerId, color)
  }

  /**
   * Zeigt die Positionen des übergebenen Schritts an. Realtime-Nachrichten
   * werden anschließend nur noch für diesen Schritt übernommen.
   */
  setStep(step: Step | null): void {
    if (!this.playersContainer) {
      return
    }

    if (step) {
      this.movePlayerUseCase?.setStepId(step.id)
      this.applyPlayerPositionUpdateUseCase?.setStepId(step.id)
      this.requestPlayerCalloutUseCase?.setStepId(step.id)
      this.moveBotUseCase?.setStepId(step.id)
      this.applyBotPositionUpdateUseCase?.setStepId(step.id)
      this.requestBotCalloutUseCase?.setStepId(step.id)
    }

    this.playersContainer.applyStep(step, this.spawnPoints)
    this.playersContainer.emitInitialPositions()
    void this.playersContainer.requestInitialCallouts()

    const botsContainer = this.botsContainer

    if (botsContainer) {
      botsContainer.applyStep(step, this.botSpawnPoints)
      botsContainer.emitInitialPositions()
      botsContainer.requestInitialCallouts()
    }
  }

  destroy(): void {
    // Stop rendering and realtime updates before tearing down the stage.
    this.destroyed = true
    this.unsubscribePositionUpdate?.()
    this.unsubscribePositionUpdate = null
    this.unsubscribePositionRejected?.()
    this.unsubscribePositionRejected = null
    this.unsubscribeBotPositionUpdate?.()
    this.unsubscribeBotPositionUpdate = null
    this.unsubscribeBotMoveRejected?.()
    this.unsubscribeBotMoveRejected = null
    this.unsubscribeStrategyUpdated?.()
    this.unsubscribeStrategyUpdated = null
    this.realtime?.disconnect()
    this.realtime = null
    this.ticker?.stop()
    this.ticker?.destroy()
    this.ticker = null
    this.removeWheelListener?.()
    this.removeWheelListener = null
    this.mapContainer?.destroy()
    this.mapContainer = null
    this.playersContainer = null
    this.botsContainer = null
    this.movePlayerUseCase = null
    this.applyPlayerPositionUpdateUseCase = null
    this.requestPlayerCalloutUseCase = null
    this.moveBotUseCase = null
    this.applyBotPositionUpdateUseCase = null
    this.requestBotCalloutUseCase = null
    this.spawnPoints = []
    this.botSpawnPoints = []
    this.renderer?.destroy({ removeView: true })
    this.renderer = null
  }

  private createStrategyPlayers(strategy: Strategy, step: Step | null, mapId: string): Player[] {
    if (!step) {
      return []
    }

    return strategy.team.players.map((teamPlayer) => {
      const position =
        step.playerPositions.find((entry) => entry.playerId === teamPlayer.id)?.position ?? null

      return new Player(teamPlayer.id, teamPlayer.name, mapId, position, teamPlayer.color)
    })
  }

  private createRealtime(strategy?: Strategy): StrategyRealtimePort {
    if (!strategy) {
      return new OfflineStrategyRealtimeAdapter()
    }

    const url = this.options.socketUrl ?? import.meta.env.VITE_SOCKET_URL ?? baseUrl
    const connection = new SocketConnection({
      url,
      getToken: getAccessToken,
      refreshToken: refreshAccessToken,
    })
    const client = new SocketClient(connection)

    return new SocketStrategyRealtimeAdapter(client, strategy.id)
  }
}
