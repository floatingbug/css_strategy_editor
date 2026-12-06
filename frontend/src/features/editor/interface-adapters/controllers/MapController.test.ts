import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PlayerCalloutState } from '../../application/models/PlayerCalloutState'
import type { UpdatePlayerPositionUseCase } from '../../application/use-cases/UpdatePlayerPositionUseCase'
import { MapArea } from '../../domain/entities/MapArea'
import { Player } from '../../domain/entities/Player'
import { Position } from '../../domain/value-objects/Position'
import { MapController } from './MapController'

function state(): PlayerCalloutState {
  return {
    player: new Player('player-1', 'de_test', new Position(0.2, 0.2)),
    area: new MapArea('a', 'A', []),
    matchType: 'exact',
  }
}

function createController(execute: ReturnType<typeof vi.fn>) {
  const onStateChange = vi.fn()
  const controller = new MapController({
    mapId: 'de_test',
    updatePlayerPositionUseCase: {
      execute,
    } as unknown as UpdatePlayerPositionUseCase,
    screenToNormalized: (point) => ({ x: point.x / 1000, y: point.y / 1000 }),
    onStateChange,
  })

  return { controller, onStateChange }
}

describe('MapController', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('delegiert die normalisierte Position an den Use Case', () => {
    const execute = vi.fn().mockReturnValue(state())
    const { controller, onStateChange } = createController(execute)

    controller.handlePointerDown({ x: 200, y: 300 }, 0)

    expect(execute).toHaveBeenCalledWith({
      mapId: 'de_test',
      position: { x: 0.2, y: 0.3 },
    })
    expect(onStateChange).toHaveBeenCalledWith(state())
  })

  it('ignoriert ungültige Positionen ohne Zustandsänderung', () => {
    const execute = vi.fn().mockReturnValue(null)
    const { controller, onStateChange } = createController(execute)

    controller.handlePointerDown({ x: 900, y: 900 }, 0)

    expect(onStateChange).not.toHaveBeenCalled()
  })

  it('aktualisiert den Spieler fortlaufend beim Ziehen', () => {
    const execute = vi.fn().mockReturnValue(state())
    const { controller, onStateChange } = createController(execute)

    controller.handlePointerDown({ x: 200, y: 200 }, 0)
    controller.handlePointerMove({ x: 300, y: 300 })

    expect(execute).toHaveBeenCalledTimes(2)
    expect(onStateChange).toHaveBeenCalledTimes(2)
  })

  it('stoppt die Aktualisierung nach Pointerup', () => {
    const execute = vi.fn().mockReturnValue(state())
    const { controller, onStateChange } = createController(execute)

    controller.handlePointerDown({ x: 200, y: 200 }, 0)
    controller.handlePointerUp()
    controller.handlePointerMove({ x: 300, y: 300 })

    expect(execute).toHaveBeenCalledTimes(1)
    expect(onStateChange).toHaveBeenCalledTimes(1)
  })

  it('ignoriert andere Maustasten', () => {
    const execute = vi.fn().mockReturnValue(state())
    const { controller, onStateChange } = createController(execute)

    controller.handlePointerDown({ x: 200, y: 200 }, 2)

    expect(execute).not.toHaveBeenCalled()
    expect(onStateChange).not.toHaveBeenCalled()
  })

  it('verwirft außerhalb liegende Bewegungen während des Ziehens', () => {
    const execute = vi.fn().mockReturnValueOnce(state()).mockReturnValueOnce(null)
    const { controller, onStateChange } = createController(execute)

    controller.handlePointerDown({ x: 200, y: 200 }, 0)
    controller.handlePointerMove({ x: 900, y: 900 })

    expect(onStateChange).toHaveBeenCalledTimes(1)
  })
})
