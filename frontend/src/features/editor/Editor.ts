import { FindPlayerMapAreaUseCase } from './application/use-cases/FindPlayerMapAreaUseCase'
import type { MapRepository } from './application/ports/MapRepository'
import type { MapArea } from './domain/entities/MapArea'
import type { Player } from './domain/entities/Player'
import { MapAreaService } from './domain/services/MapAreaService'
import { MapRepositoryAdapter } from './interface-adapters/gateways/MapRepositoryAdapter'
import { MapLoader } from './maps/MapLoader'
import { PixiApp } from './presentation/pixi/PixiApp'
import { MapRenderer } from './presentation/pixi/mapRenderer'

const DEFAULT_MAP_ID = 'de_mirage'

/**
 * Fassade für die Kartenfläche: erzeugt die PixiApp, lädt die aktive Map,
 * übergibt sie an den MapRenderer, verdrahtet die Map-Area-Ermittlung und
 * kapselt den Lebenszyklus.
 */
export class Editor {
  private readonly app = new PixiApp()
  private readonly maps: MapRepository
  private readonly findPlayerMapAreaUseCase: FindPlayerMapAreaUseCase
  private renderer: MapRenderer | null = null

  constructor() {
    const mapLoader = new MapLoader()
    const mapRepository = new MapRepositoryAdapter(mapLoader)
    const mapAreaService = new MapAreaService()

    this.maps = mapRepository
    this.findPlayerMapAreaUseCase = new FindPlayerMapAreaUseCase(mapRepository, mapAreaService)
  }

  findPlayerMapArea(player: Player): MapArea | null {
    return this.findPlayerMapAreaUseCase.execute(player)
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
    this.renderer = new MapRenderer(this.app, map)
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
