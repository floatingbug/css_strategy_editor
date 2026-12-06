import type { PlayerCalloutState } from './application/models/PlayerCalloutState'
import { FindNearestMapAreaUseCase } from './application/use-cases/FindNearestMapAreaUseCase'
import { FindPlayerMapAreaUseCase } from './application/use-cases/FindPlayerMapAreaUseCase'
import { UpdatePlayerPositionUseCase } from './application/use-cases/UpdatePlayerPositionUseCase'
import type { MapRepository } from './application/ports/MapRepository'
import { MapAreaDistanceService } from './domain/services/MapAreaDistanceService'
import { MapAreaService } from './domain/services/MapAreaService'
import { MapController } from './interface-adapters/controllers/MapController'
import { MapRepositoryAdapter } from './interface-adapters/gateways/MapRepositoryAdapter'
import { MapLoader } from './maps/MapLoader'
import { PixiApp } from './presentation/pixi/PixiApp'
import { MapRenderer } from './presentation/pixi/mapRenderer'

const DEFAULT_MAP_ID = 'de_mirage'

export type PlayerCalloutChange = PlayerCalloutState

export interface EditorOptions {
  readonly onPlayerCalloutChange?: (change: PlayerCalloutChange) => void
}

/**
 * Fassade für die Kartenfläche: erzeugt die PixiApp, lädt die aktive Map,
 * verdrahtet den MapController mit dem MapRenderer und kapselt den Lebenszyklus.
 */
export class Editor {
  private readonly app = new PixiApp()
  private readonly maps: MapRepository
  private readonly mapAreaService = new MapAreaService()
  private readonly updatePlayerPositionUseCase: UpdatePlayerPositionUseCase
  private readonly onPlayerCalloutChange: (change: PlayerCalloutChange) => void
  private renderer: MapRenderer | null = null

  constructor(options: EditorOptions = {}) {
    const mapLoader = new MapLoader()
    const mapRepository = new MapRepositoryAdapter(mapLoader)
    const findPlayerMapAreaUseCase = new FindPlayerMapAreaUseCase(
      mapRepository,
      this.mapAreaService,
    )
    const findNearestMapAreaUseCase = new FindNearestMapAreaUseCase(
      mapRepository,
      this.mapAreaService,
      new MapAreaDistanceService(),
    )

    this.maps = mapRepository
    this.onPlayerCalloutChange = options.onPlayerCalloutChange ?? (() => undefined)
    this.updatePlayerPositionUseCase = new UpdatePlayerPositionUseCase(
      mapRepository,
      this.mapAreaService,
      findPlayerMapAreaUseCase,
      findNearestMapAreaUseCase,
    )
  }

  async init(host: HTMLElement): Promise<void> {
    if (this.renderer) {
      return
    }

    const map = this.maps.getById(DEFAULT_MAP_ID)

    if (!map) {
      throw new Error(`Map ${DEFAULT_MAP_ID} not found`)
    }

    await this.app.init(host)

    const mapController = new MapController({
      mapId: map.id,
      updatePlayerPositionUseCase: this.updatePlayerPositionUseCase,
      screenToNormalized: (point) => {
        if (!this.renderer) {
          throw new Error('Map renderer is not initialized')
        }

        return this.renderer.viewport.screenToNormalized(point)
      },
      onStateChange: (state) => {
        this.renderer?.renderPlayerState(state)
        this.onPlayerCalloutChange(state)
      },
    })

    this.renderer = new MapRenderer(this.app, map, mapController)
    await this.renderer.mount()
  }

  resize(width: number, height: number): void {
    if (!this.renderer) {
      return
    }

    this.app.resize(width, height)
    this.renderer.resize()
  }

  destroy(): void {
    this.renderer?.destroy()
    this.renderer = null
    this.app.destroy()
  }
}
