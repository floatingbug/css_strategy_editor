import type { PlayerCalloutState } from '../application/models/PlayerCalloutState'
import type { MapRepository } from '../application/ports/MapRepository'
import { FindNearestMapAreaUseCase } from '../application/useCases/FindNearestMapAreaUseCase'
import { FindPlayerMapAreaUseCase } from '../application/useCases/FindPlayerMapAreaUseCase'
import { UpdatePlayerPositionUseCase } from '../application/useCases/UpdatePlayerPositionUseCase'
import { Player } from '../domain/entities/Player'
import { MapAreaDistanceService } from '../domain/services/MapAreaDistanceService'
import { MapAreaService } from '../domain/services/MapAreaService'
import { MapController } from '../interface-adapters/controllers/MapController'
import { MapRepositoryAdapter } from '../interface-adapters/gateways/MapRepositoryAdapter'
import { MapLoader } from '../maps/MapLoader'
import { PixiApp } from './pixi/PixiApp'
import { EditorStage } from './stages/EditorStage'

const DEFAULT_MAP_ID = 'de_mirage'
const PLAYER_ID = 'player-1'

export type PlayerCalloutChange = PlayerCalloutState

export interface GameOptions {
  readonly onPlayerCalloutChange?: (change: PlayerCalloutChange) => void
}

/**
 * Fassade für die Kartenfläche: erzeugt die PixiApp, verdrahtet Domain,
 * Application, Controller und EditorStage und kapselt den Lebenszyklus.
 */
export class Game {
  private readonly app = new PixiApp()
  private readonly maps: MapRepository
  private readonly mapAreaService = new MapAreaService()
  private readonly player = new Player(PLAYER_ID, DEFAULT_MAP_ID)
  private readonly updatePlayerPositionUseCase: UpdatePlayerPositionUseCase
  private readonly onPlayerCalloutChange: (change: PlayerCalloutChange) => void
  private stage: EditorStage | null = null

  constructor(options: GameOptions = {}) {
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
      this.player,
      mapRepository,
      this.mapAreaService,
      findPlayerMapAreaUseCase,
      findNearestMapAreaUseCase,
    )
  }

  async init(host: HTMLElement): Promise<void> {
    if (this.stage) {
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
        if (!this.stage) {
          throw new Error('Editor stage is not initialized')
        }

        return this.stage.viewport.screenToNormalized(point)
      },
      onStateChange: (state) => {
        this.stage?.renderPlayerState(state)
        this.onPlayerCalloutChange(state)
      },
    })

    this.stage = new EditorStage(this.app, map, mapController)
    this.app.stage.addChild(this.stage)
    await this.stage.mount()
  }

  resize(width: number, height: number): void {
    this.app.resize(width, height)
    this.stage?.resize()
  }

  destroy(): void {
    this.stage?.destroy()
    this.stage = null
    this.app.destroy()
  }
}
