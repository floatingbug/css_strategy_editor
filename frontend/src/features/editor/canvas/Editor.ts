import { autoDetectRenderer, Ticker } from 'pixi.js'
import type { Renderer } from 'pixi.js'

import { getAccessToken, refreshAccessToken } from '@/shared/api/authSession'
import { baseUrl } from '@/shared/api/baseUrl'

import type { PlayerMoveContext } from '../application/models/PlayerMoveContext'
import type { PlayerPositionChange } from '../application/models/PlayerPositionChange'
import type { StrategyRealtimePort } from '../application/ports/StrategyRealtimePort'
import { ApplyPlayerPositionUpdateUseCase } from '../application/useCases/ApplyPlayerPositionUpdateUseCase'
import { MovePlayerUseCase } from '../application/useCases/MovePlayerUseCase'
import { Player } from '../domain/entities/player/Player'
import type { Position } from '../domain/valueObjects/Position'
import { PlayerController } from '../interface-adapters/controllers/PlayerController'
import { OfflineStrategyRealtimeAdapter } from '../interface-adapters/gateways/OfflineStrategyRealtimeAdapter'
import { SocketStrategyRealtimeAdapter } from '../interface-adapters/gateways/SocketStrategyRealtimeAdapter'
import { SocketClient } from '../interface-adapters/socketio/SocketClient'
import { SocketConnection } from '../interface-adapters/socketio/SocketConnection'
import { getMapDefinition, DEFAULT_MAP_ID } from '../maps/definitions'
import { createMapContainer } from './pixi/containers/createMapContainer'
import type { MapContainer } from './pixi/containers/MapContainer'
import { PlayerContainer } from './pixi/containers/PlayerContainer'

export type { PlayerPositionChange }

const PLAYER_ID = 'player-1'
const OFFLINE_STRATEGY_ID = 'offline'
const OFFLINE_STEP_ID = 'offline'
const BACKGROUND_COLOR = 0x0b1220
const MIN_SIZE = 1

export interface EditorOptions {
  readonly playerMoveContext?: PlayerMoveContext
  readonly mapId?: string
  readonly initialPosition?: Position | null
  readonly realtime?: StrategyRealtimePort
  readonly socketUrl?: string
  readonly onPlayerPositionChange?: (change: PlayerPositionChange) => void
}

// Pixi needs positive dimensions; fall back to 1px for hidden hosts.
function measure(host: HTMLElement): { width: number; height: number } {
  return {
    width: Math.max(host.clientWidth, MIN_SIZE),
    height: Math.max(host.clientHeight, MIN_SIZE),
  }
}

/**
 * Composition root for the map canvas: creates the renderer, the map container,
 * the realtime port and the player controller, and owns their lifecycle.
 */
export class Editor {
  private readonly onPlayerPositionChange: (change: PlayerPositionChange) => void
  private renderer: Renderer | null = null
  private ticker: Ticker | null = null
  private mapContainer: MapContainer | null = null
  private realtime: StrategyRealtimePort | null = null
  private unsubscribePositionUpdate: (() => void) | null = null
  private unsubscribePositionRejected: (() => void) | null = null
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

    const mapId = this.options.mapId ?? DEFAULT_MAP_ID

    if (!getMapDefinition(mapId)) {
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

    const playerMoveContext = this.options.playerMoveContext ?? {
      strategyId: OFFLINE_STRATEGY_ID,
      stepId: OFFLINE_STEP_ID,
      playerId: PLAYER_ID,
    }

    // Build the player, the use cases and the realtime port.
    const player = new Player(
      playerMoveContext.playerId,
      mapId,
      this.options.initialPosition ?? null,
    )
    const realtime = this.options.realtime ?? this.createRealtime(playerMoveContext)
    const movePlayerUseCase = new MovePlayerUseCase(realtime, playerMoveContext)
    const applyPlayerPositionUpdateUseCase = new ApplyPlayerPositionUpdateUseCase(
      player,
      playerMoveContext,
    )
    const playerController = new PlayerController({
      movePlayerUseCase,
      applyPlayerPositionUpdateUseCase,
      onPlayerPositionChange: this.onPlayerPositionChange,
    })

    // Create every child container in the composition root.
    const playerContainer = new PlayerContainer(playerController)

    this.realtime = realtime
    this.unsubscribePositionUpdate = realtime.onPlayerPositionUpdated((message) => {
      const change = playerController.applyPlayerPositionUpdate(message)

      if (change) {
        playerContainer.showPosition(change.position)
      }
    })
    this.unsubscribePositionRejected = realtime.onPlayerMoveRejected((message) => {
      playerContainer.showPosition(playerController.applyPlayerMoveRejected(message))
    })
    realtime.connect()

    const initialPosition = this.options.initialPosition ?? null

    if (initialPosition) {
      this.onPlayerPositionChange({
        playerId: playerMoveContext.playerId,
        position: initialPosition,
        callout: null,
        calloutMatchType: null,
      })

      void realtime
        .requestPlayerCallout({
          ...playerMoveContext,
          position: initialPosition,
        })
        .then((callout) => {
          if (!callout || this.destroyed) {
            return
          }

          this.onPlayerPositionChange({
            playerId: playerMoveContext.playerId,
            position: initialPosition,
            callout: callout.callout,
            calloutMatchType: callout.calloutMatchType,
          })
        })
    }

    // The map container is the main stage and receives its child container.
    const mapContainer = createMapContainer(mapId, renderer.screen, playerContainer)

    if (!mapContainer) {
      throw new Error(`Unsupported map: ${mapId}`)
    }

    this.mapContainer = mapContainer

    // Wait for the radar texture, then lay out the scene for the current screen.
    await mapContainer.ready
    mapContainer.resize()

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

  destroy(): void {
    // Stop rendering and realtime updates before tearing down the stage.
    this.destroyed = true
    this.unsubscribePositionUpdate?.()
    this.unsubscribePositionUpdate = null
    this.unsubscribePositionRejected?.()
    this.unsubscribePositionRejected = null
    this.realtime?.disconnect()
    this.realtime = null
    this.ticker?.stop()
    this.ticker?.destroy()
    this.ticker = null
    this.mapContainer?.destroy()
    this.mapContainer = null
    this.renderer?.destroy({ removeView: true })
    this.renderer = null
  }

  private createRealtime(playerMoveContext: PlayerMoveContext): StrategyRealtimePort {
    if (!this.options.playerMoveContext) {
      return new OfflineStrategyRealtimeAdapter()
    }

    const url = this.options.socketUrl ?? import.meta.env.VITE_SOCKET_URL ?? baseUrl
    const connection = new SocketConnection({
      url,
      getToken: getAccessToken,
      refreshToken: refreshAccessToken,
    })
    const client = new SocketClient(connection)

    return new SocketStrategyRealtimeAdapter(client, playerMoveContext.strategyId)
  }
}
