import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Point } from 'pixi.js'

import type { FindCalloutUseCase } from '../../application/useCases/FindCalloutUseCase'
import type { UpdatePlayerPositionUseCase } from '../../application/useCases/UpdatePlayerPositionUseCase'
import { MapArea } from '../../domain/entities/mapArea/MapArea'
import { Player } from '../../domain/entities/player/Player'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { MapViewport } from '../../editor/pixi/MapViewport'
import { PlayerController } from './PlayerController'

const viewport = new MapViewport(800, 450, 2048, 2048)

function createPlayer(): Player {
  return new Player('player-1', 'de_test', new PlayerPosition('player-1', 0.5, 0.5))
}

function createController(
  overrides: {
    updatePlayer?: ReturnType<typeof vi.fn>
    findCallout?: ReturnType<typeof vi.fn>
  } = {},
) {
  const onCalloutChange = vi.fn()
  const updatePlayer = overrides.updatePlayer ?? vi.fn()
  const findCallout = overrides.findCallout ?? vi.fn()
  const controller = new PlayerController({
    updatePlayerPositionUseCase: {
      execute: updatePlayer,
    } as unknown as UpdatePlayerPositionUseCase,
    findCalloutUseCase: {
      execute: findCallout,
    } as unknown as FindCalloutUseCase,
    onCalloutChange,
  })

  return { controller, onCalloutChange, updatePlayer, findCallout }
}

describe('PlayerController', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rechnet Pixi-Punkte um, ruft die Use Cases auf und gibt einen Pixi-Point zurück', () => {
    const player = createPlayer()
    const area = new MapArea('a', 'A', [])
    const updatePlayer = vi.fn().mockReturnValue(player)
    const findCallout = vi.fn().mockReturnValue({ area, matchType: 'exact' })
    const { controller, onCalloutChange } = createController({ updatePlayer, findCallout })

    const result = controller.movePlayer(new Point(400, 225), viewport)

    expect(updatePlayer).toHaveBeenCalledWith({ x: 0.5, y: 0.5 })
    expect(findCallout).toHaveBeenCalledWith(player)
    expect(onCalloutChange).toHaveBeenCalledWith({ player, area, matchType: 'exact' })
    expect(result).toBeInstanceOf(Point)
    expect(result?.x).toBeCloseTo(400)
    expect(result?.y).toBeCloseTo(225)
  })

  it('liefert null, wenn die Position ungültig ist', () => {
    const updatePlayer = vi.fn().mockReturnValue(null)
    const findCallout = vi.fn()
    const { controller, onCalloutChange } = createController({ updatePlayer, findCallout })

    const result = controller.movePlayer(new Point(0, 0), viewport)

    expect(result).toBeNull()
    expect(findCallout).not.toHaveBeenCalled()
    expect(onCalloutChange).not.toHaveBeenCalled()
  })

  it('merkt sich die neue Position für ein späteres Layout', () => {
    const player = createPlayer()
    const updatePlayer = vi.fn().mockReturnValue(player)
    const findCallout = vi.fn().mockReturnValue({ area: null, matchType: 'exact' })
    const { controller } = createController({ updatePlayer, findCallout })

    expect(controller.getPosition()).toBeNull()

    controller.movePlayer(new Point(400, 225), viewport)

    expect(controller.getPosition()).toBe(player.position)
  })
})
