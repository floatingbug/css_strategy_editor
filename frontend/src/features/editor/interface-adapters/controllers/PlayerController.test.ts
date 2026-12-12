import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Point } from 'pixi.js'

import type { UpdatePlayerPositionUseCase } from '../../application/useCases/UpdatePlayerPositionUseCase'
import { Player } from '../../domain/entities/player/Player'
import { Position } from '../../domain/valueObjects/Position'
import { MapViewport } from '../../editor/pixi/MapViewport'
import { PlayerController } from './PlayerController'

const viewport = new MapViewport(800, 450, 2048, 2048)

function createPlayer(): Player {
  return new Player('player-1', 'de_test', new Position(0.5, 0.5))
}

function createController(overrides: { updatePlayer?: ReturnType<typeof vi.fn> } = {}) {
  const onPlayerPositionChange = vi.fn()
  const updatePlayer = overrides.updatePlayer ?? vi.fn()
  const controller = new PlayerController({
    updatePlayerPositionUseCase: {
      execute: updatePlayer,
    } as unknown as UpdatePlayerPositionUseCase,
    onPlayerPositionChange,
  })

  return { controller, onPlayerPositionChange, updatePlayer }
}

describe('PlayerController', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rechnet Pixi-Punkte um, ruft den Use Case auf und gibt einen Pixi-Point zurück', () => {
    const player = createPlayer()
    const updatePlayer = vi.fn().mockReturnValue(player)
    const { controller, onPlayerPositionChange } = createController({ updatePlayer })

    const result = controller.movePlayer(new Point(400, 225), viewport)

    expect(updatePlayer).toHaveBeenCalledWith({ x: 0.5, y: 0.5 })
    expect(onPlayerPositionChange).toHaveBeenCalledWith({
      playerId: 'player-1',
      position: player.position,
      callout: null,
    })
    expect(result).toBeInstanceOf(Point)
    expect(result?.x).toBeCloseTo(400)
    expect(result?.y).toBeCloseTo(225)
  })

  it('liefert null, wenn der Spieler keine Position hat', () => {
    const player = new Player('player-1', 'de_test')
    const updatePlayer = vi.fn().mockReturnValue(player)
    const { controller, onPlayerPositionChange } = createController({ updatePlayer })

    const result = controller.movePlayer(new Point(400, 225), viewport)

    expect(result).toBeNull()
    expect(onPlayerPositionChange).not.toHaveBeenCalled()
  })

  it('merkt sich die neue Position für ein späteres Layout', () => {
    const player = createPlayer()
    const updatePlayer = vi.fn().mockReturnValue(player)
    const { controller } = createController({ updatePlayer })

    expect(controller.getPosition()).toBeNull()

    controller.movePlayer(new Point(400, 225), viewport)

    expect(controller.getPosition()).toBe(player.position)
  })
})
