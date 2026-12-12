import { autoDetectRenderer, Ticker } from 'pixi.js'
import type { Renderer } from 'pixi.js'

import type { PlayerPositionChange } from '../application/models/PlayerPositionChange'
import { UpdatePlayerPositionUseCase } from '../application/useCases/UpdatePlayerPositionUseCase'
import { Player } from '../domain/entities/player/Player'
import { PlayerController } from '../interface-adapters/controllers/PlayerController'
import { mirage } from '../maps/definitions/mirage'
import type { MapContainer } from './pixi/containers/MapContainer'
import { MirageContainer } from './pixi/containers/MirageContainer'
import { PlayerContainer } from './pixi/containers/PlayerContainer'

export type { PlayerPositionChange }

const PLAYER_ID = 'player-1'
const BACKGROUND_COLOR = 0x0b1220
const MIN_SIZE = 1

export interface EditorOptions {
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
 * Composition root for the map canvas: creates the renderer, the map container
 * and the player controller, and owns their lifecycle.
 */
export class Editor {
  private readonly onPlayerPositionChange: (change: PlayerPositionChange) => void
  private renderer: Renderer | null = null
  private ticker: Ticker | null = null
  private mapContainer: MapContainer | null = null

  constructor(options: EditorOptions = {}) {
    this.onPlayerPositionChange = options.onPlayerPositionChange ?? (() => undefined)
  }

  async init(host: HTMLElement): Promise<void> {
    // Guard against double initialization.
    if (this.mapContainer) {
      return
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

    // Build the player and the use case.
    const player = new Player(PLAYER_ID, mirage.id)
    const updatePlayerPositionUseCase = new UpdatePlayerPositionUseCase(player)

    // Wire the use case into the controller. The callout comes from the server.
    const playerController = new PlayerController({
      updatePlayerPositionUseCase,
      onPlayerPositionChange: this.onPlayerPositionChange,
    })

    // Create every child container in the composition root.
    const playerContainer = new PlayerContainer(playerController)

    // The map container is the main stage and receives its child container.
    const mapContainer = new MirageContainer(renderer.screen, playerContainer)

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
    // Stop rendering before tearing down the stage and the renderer.
    this.ticker?.stop()
    this.ticker?.destroy()
    this.ticker = null
    this.mapContainer?.destroy()
    this.mapContainer = null
    this.renderer?.destroy({ removeView: true })
    this.renderer = null
  }
}
