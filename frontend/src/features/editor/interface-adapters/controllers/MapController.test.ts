import { beforeEach, describe, expect, it, vi } from 'vitest'

import { FindNearestMapAreaUseCase } from '../../application/use-cases/FindNearestMapAreaUseCase'
import { FindPlayerMapAreaUseCase } from '../../application/use-cases/FindPlayerMapAreaUseCase'
import type { MapRepository } from '../../application/ports/MapRepository'
import { MapArea } from '../../domain/entities/MapArea'
import type { MapDefinition } from '../../domain/models/MapDefinition'
import { MapAreaDistanceService } from '../../domain/services/MapAreaDistanceService'
import { MapAreaService } from '../../domain/services/MapAreaService'
import { Position } from '../../domain/value-objects/Position'
import { MapController } from './MapController'
import type { MapPlayerState } from './MapController'

class FakeMapRepository implements MapRepository {
  constructor(private readonly map: MapDefinition) {}

  getById(): MapDefinition {
    return this.map
  }
}

function square(id: string, x: number, y: number, size: number): MapArea {
  return new MapArea(id, id, [
    {
      exterior: [
        new Position(x, y),
        new Position(x + size, y),
        new Position(x + size, y + size),
        new Position(x, y + size),
      ],
      holes: [],
    },
  ])
}

function createMap(areas: readonly MapArea[], silhouetteMax = 1): MapDefinition {
  return {
    id: 'de_test',
    name: 'Test',
    imagePath: '/test.png',
    width: 1000,
    height: 1000,
    silhouette: {
      polygons: [
        {
          exterior: [
            new Position(0, 0),
            new Position(silhouetteMax, 0),
            new Position(silhouetteMax, silhouetteMax),
            new Position(0, silhouetteMax),
          ],
          holes: [],
        },
      ],
    },
    areas,
  }
}

function createController(map: MapDefinition, onStateChange = vi.fn()) {
  const repository = new FakeMapRepository(map)
  const mapAreaService = new MapAreaService()

  return new MapController({
    map,
    mapAreaService,
    findPlayerMapAreaUseCase: new FindPlayerMapAreaUseCase(repository, mapAreaService),
    findNearestMapAreaUseCase: new FindNearestMapAreaUseCase(
      repository,
      mapAreaService,
      new MapAreaDistanceService(),
    ),
    screenToNormalized: (point) => ({ x: point.x / 1000, y: point.y / 1000 }),
    onStateChange,
  })
}

describe('MapController', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('platziert den Spieler und erkennt exakt', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const second = square('b', 0.6, 0.6, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first, second]), onStateChange)

    controller.handlePointerDown({ x: 200, y: 200 }, 0)

    const state = onStateChange.mock.calls[0]![0] as MapPlayerState

    expect(state.player?.position.x).toBeCloseTo(0.2)
    expect(state.player?.position.y).toBeCloseTo(0.2)
    expect(state.area).toBe(first)
    expect(state.matchType).toBe('exact')
  })

  it('aktualisiert den Spieler bei einem zweiten Klick', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const second = square('b', 0.6, 0.6, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first, second]), onStateChange)

    controller.handlePointerDown({ x: 200, y: 200 }, 0)
    controller.handlePointerDown({ x: 650, y: 650 }, 0)

    expect(onStateChange).toHaveBeenCalledTimes(2)
    const state = onStateChange.mock.calls[1]![0] as MapPlayerState

    expect(state.player?.position.x).toBeCloseTo(0.65)
    expect(state.player?.position.y).toBeCloseTo(0.65)
    expect(state.area).toBe(second)
    expect(state.matchType).toBe('exact')
  })

  it('aktualisiert den Spieler fortlaufend beim Ziehen und stoppt bei Pointerup', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const second = square('b', 0.6, 0.6, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first, second]), onStateChange)

    controller.handlePointerDown({ x: 200, y: 200 }, 0)
    controller.handlePointerMove({ x: 650, y: 650 })

    expect(onStateChange).toHaveBeenCalledTimes(2)

    controller.handlePointerUp()
    controller.handlePointerMove({ x: 200, y: 200 })

    expect(onStateChange).toHaveBeenCalledTimes(2)
  })

  it('lehnt Positionen außerhalb der Silhouette ab', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first], 0.5), onStateChange)

    controller.handlePointerDown({ x: 800, y: 800 }, 0)

    expect(onStateChange).not.toHaveBeenCalled()
  })

  it('ignoriert außerhalb liegende Positionen während des Ziehens', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first], 0.5), onStateChange)

    controller.handlePointerDown({ x: 200, y: 200 }, 0)
    controller.handlePointerMove({ x: 800, y: 800 })

    expect(onStateChange).toHaveBeenCalledTimes(1)

    controller.handlePointerMove({ x: 250, y: 250 })

    expect(onStateChange).toHaveBeenCalledTimes(2)
  })

  it('verwendet den nächstgelegenen Callout als Fallback', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const second = square('b', 0.6, 0.6, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first, second]), onStateChange)

    controller.handlePointerDown({ x: 400, y: 600 }, 0)

    const state = onStateChange.mock.calls[0]![0] as MapPlayerState

    expect(state.area).toBe(second)
    expect(state.matchType).toBe('nearest')
  })

  it('verwendet die Reihenfolge in map.areas bei Gleichstand', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const second = square('b', 0.6, 0.6, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first, second]), onStateChange)

    controller.handlePointerDown({ x: 450, y: 450 }, 0)

    const state = onStateChange.mock.calls[0]![0] as MapPlayerState

    expect(state.area).toBe(first)
    expect(state.matchType).toBe('nearest')
  })

  it('rechnet Bildschirmkoordinaten über die injizierte Funktion um', () => {
    const first = square('a', 0.1, 0.1, 0.2)
    const onStateChange = vi.fn<(state: MapPlayerState) => void>()
    const controller = createController(createMap([first]), onStateChange)

    controller.handlePointerDown({ x: 250, y: 300 }, 0)

    const state = onStateChange.mock.calls[0]![0] as MapPlayerState

    expect(state.player?.position.x).toBeCloseTo(0.25)
    expect(state.player?.position.y).toBeCloseTo(0.3)
  })
})
