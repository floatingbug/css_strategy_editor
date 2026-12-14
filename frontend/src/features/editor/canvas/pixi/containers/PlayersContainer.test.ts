import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ApplyPlayerPositionUpdateUseCase } from '../../../application/useCases/ApplyPlayerPositionUpdateUseCase'
import type { MovePlayerUseCase } from '../../../application/useCases/MovePlayerUseCase'
import type { RequestPlayerCalloutUseCase } from '../../../application/useCases/RequestPlayerCalloutUseCase'
import { Player } from '../../../domain/entities/player/Player'
import { Step } from '../../../domain/entities/strategy/Step'
import { PlayerPosition } from '../../../domain/valueObjects/PlayerPosition'
import { Position } from '../../../domain/valueObjects/Position'
import type { MapViewport } from '../MapViewport'

const pixiMock = vi.hoisted(() => {
  class Container {
    static instances: Container[] = []

    children: unknown[] = []
    destroyCalls = 0

    constructor() {
      Container.instances.push(this)
    }

    addChild(...children: unknown[]): this {
      this.children.push(...children)
      return this
    }

    destroy(): void {
      this.destroyCalls += 1
    }
  }

  return { Container }
})

const playerControllerMock = vi.hoisted(() => {
  class PlayerController {
    static instances: PlayerController[] = []

    readonly options: unknown
    readonly emitInitialPosition = vi.fn()
    readonly requestInitialCallout = vi.fn()
    readonly applyPlayerPositionUpdate = vi.fn()
    readonly applyPlayerMoveRejected = vi.fn()
    readonly applyStepPosition = vi.fn()

    constructor(options: unknown) {
      this.options = options
      PlayerController.instances.push(this)
    }
  }

  return { PlayerController }
})

const playerContainerMock = vi.hoisted(() => {
  class PlayerContainer {
    static instances: PlayerContainer[] = []

    isPlaced = false
    readonly layout = vi.fn()
    readonly placeAt = vi.fn()
    readonly showPosition = vi.fn()
    readonly setColor = vi.fn()
    readonly destroy = vi.fn()

    constructor(
      readonly playerController: unknown,
      readonly onSelect?: () => void,
    ) {
      PlayerContainer.instances.push(this)
    }
  }

  return { PlayerContainer }
})

vi.mock('pixi.js', () => ({
  Container: pixiMock.Container,
}))
vi.mock('../../../interface-adapters/controllers/PlayerController', () => ({
  PlayerController: playerControllerMock.PlayerController,
}))
vi.mock('./PlayerContainer', () => ({
  PlayerContainer: playerContainerMock.PlayerContainer,
}))

import { PlayersContainer } from './PlayersContainer'

function player(id: string, position: Position | null = null): Player {
  return new Player(id, 'Player', 'de_test', position)
}

const movePlayerUseCase = {} as MovePlayerUseCase
const applyPlayerPositionUpdateUseCase = {} as ApplyPlayerPositionUpdateUseCase
const requestPlayerCalloutUseCase = {} as RequestPlayerCalloutUseCase
const onPlayerPositionChange = vi.fn()

function createContainer(players = [player('player-1'), player('player-2')]) {
  const container = new PlayersContainer({
    players,
    movePlayerUseCase,
    applyPlayerPositionUpdateUseCase,
    requestPlayerCalloutUseCase,
    onPlayerPositionChange,
  })

  return { container }
}

describe('PlayersContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Container.instances = []
    playerControllerMock.PlayerController.instances = []
    playerContainerMock.PlayerContainer.instances = []
  })

  it('erzeugt pro Player einen Controller und einen PlayerContainer', () => {
    const players = [player('player-1'), player('player-2')]
    const { container } = createContainer(players)

    expect(playerControllerMock.PlayerController.instances).toHaveLength(2)
    expect(playerContainerMock.PlayerContainer.instances).toHaveLength(2)
    expect(container.all).toHaveLength(2)
    expect(container.children).toEqual(playerContainerMock.PlayerContainer.instances)

    expect(playerControllerMock.PlayerController.instances[0]!.options).toEqual(
      expect.objectContaining({
        player: players[0],
        movePlayerUseCase,
        applyPlayerPositionUpdateUseCase,
        requestPlayerCalloutUseCase,
        onPlayerPositionChange,
      }),
    )
    expect(playerContainerMock.PlayerContainer.instances[0]!.playerController).toBe(
      playerControllerMock.PlayerController.instances[0],
    )
  })

  it('reicht die Spielerauswahl mit der Player-ID weiter', () => {
    const onPlayerSelect = vi.fn()

    new PlayersContainer({
      players: [player('player-1')],
      movePlayerUseCase,
      applyPlayerPositionUpdateUseCase,
      requestPlayerCalloutUseCase,
      onPlayerPositionChange,
      onPlayerSelect,
    })

    playerContainerMock.PlayerContainer.instances[0]!.onSelect?.()

    expect(onPlayerSelect).toHaveBeenCalledWith('player-1')
  })

  it('setzt die Farbe eines Spielers', () => {
    const { container } = createContainer([player('player-1')])

    container.setPlayerColor('player-1', '#38bdf8')

    expect(playerContainerMock.PlayerContainer.instances[0]!.setColor).toHaveBeenCalledWith(
      '#38bdf8',
    )
  })

  it('übernimmt die Positionen eines Schritts', () => {
    const { container } = createContainer()
    const position = new Position(0.4, 0.6)
    const step = new Step('step-2', 'Execute', 2, [new PlayerPosition('player-1', position)])

    container.applyStep(step)

    expect(
      playerControllerMock.PlayerController.instances[0]!.applyStepPosition,
    ).toHaveBeenCalledWith(position)
    expect(playerContainerMock.PlayerContainer.instances[0]!.showPosition).toHaveBeenCalledWith(
      position,
    )
    expect(
      playerControllerMock.PlayerController.instances[1]!.applyStepPosition,
    ).toHaveBeenCalledWith(null)
    expect(playerContainerMock.PlayerContainer.instances[1]!.showPosition).toHaveBeenCalledWith(
      null,
    )
  })

  it('zeigt Spieler ohne Position auf den Spawn-Punkten des Schritts', () => {
    const { container } = createContainer()
    const position = new Position(0.4, 0.6)
    const firstSpawn = new Position(0.1, 0.9)
    const secondSpawn = new Position(0.2, 0.8)
    const step = new Step('step-2', 'Execute', 2, [new PlayerPosition('player-1', position)])

    container.applyStep(step, [firstSpawn, secondSpawn])

    expect(
      playerControllerMock.PlayerController.instances[0]!.applyStepPosition,
    ).toHaveBeenCalledWith(position)
    expect(
      playerControllerMock.PlayerController.instances[1]!.applyStepPosition,
    ).toHaveBeenCalledWith(firstSpawn)
    expect(playerContainerMock.PlayerContainer.instances[1]!.showPosition).toHaveBeenCalledWith(
      firstSpawn,
    )
  })

  it('vergibt Spawn-Punkte für unplatzierte Spieler zyklisch', () => {
    const { container } = createContainer([
      player('player-1'),
      player('player-2'),
      player('player-3'),
    ])
    const spawns = [new Position(0.1, 0.9), new Position(0.2, 0.8)]
    const step = new Step('step-1', 'Setup', 1)

    container.applyStep(step, spawns)

    const controllers = playerControllerMock.PlayerController.instances

    expect(controllers[0]!.applyStepPosition).toHaveBeenCalledWith(spawns[0])
    expect(controllers[1]!.applyStepPosition).toHaveBeenCalledWith(spawns[1])
    expect(controllers[2]!.applyStepPosition).toHaveBeenCalledWith(spawns[0])
  })

  it('blendet beim Verlassen des Schritts alle Spieler aus, auch mit Spawn-Punkten', () => {
    const { container } = createContainer()

    container.applyStep(null, [new Position(0.1, 0.9)])

    for (const controller of playerControllerMock.PlayerController.instances) {
      expect(controller.applyStepPosition).toHaveBeenCalledWith(null)
    }

    for (const playerContainer of playerContainerMock.PlayerContainer.instances) {
      expect(playerContainer.showPosition).toHaveBeenCalledWith(null)
    }
  })

  it('blendet alle Spieler aus, wenn kein Schritt ausgewählt ist', () => {
    const { container } = createContainer()

    container.applyStep(null)

    for (const controller of playerControllerMock.PlayerController.instances) {
      expect(controller.applyStepPosition).toHaveBeenCalledWith(null)
    }

    for (const playerContainer of playerContainerMock.PlayerContainer.instances) {
      expect(playerContainer.showPosition).toHaveBeenCalledWith(null)
    }
  })

  it('meldet, ob ein Spieler noch platziert werden kann', () => {
    const { container } = createContainer()
    playerContainerMock.PlayerContainer.instances[0]!.isPlaced = true
    playerContainerMock.PlayerContainer.instances[1]!.isPlaced = true

    expect(container.hasUnplacedPlayer).toBe(false)

    playerContainerMock.PlayerContainer.instances[1]!.isPlaced = false

    expect(container.hasUnplacedPlayer).toBe(true)
  })

  it('legt alle Spieler mit demselben Viewport aus', () => {
    const { container } = createContainer()
    const viewport = {} as MapViewport

    container.layout(viewport)

    for (const playerContainer of playerContainerMock.PlayerContainer.instances) {
      expect(playerContainer.layout).toHaveBeenCalledWith(viewport)
    }
  })

  it('platziert den ersten noch nicht platzierten Spieler', () => {
    const { container } = createContainer()
    const point = { x: 10, y: 20 } as never
    const first = playerContainerMock.PlayerContainer.instances[0]!
    const second = playerContainerMock.PlayerContainer.instances[1]!
    first.isPlaced = true

    container.placeAt(point)

    expect(first.placeAt).not.toHaveBeenCalled()
    expect(second.placeAt).toHaveBeenCalledWith(point)
  })

  it('leitet Positionsänderungen an den passenden Controller weiter', () => {
    const { container } = createContainer()
    const controller = playerControllerMock.PlayerController.instances[0]!
    const change = {
      playerId: 'player-1',
      position: new Position(0.4, 0.6),
      callout: null,
      calloutMatchType: null,
    }
    controller.applyPlayerPositionUpdate.mockReturnValue(change)

    container.applyPositionUpdate({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: new Position(0.4, 0.6),
      callout: null,
      calloutMatchType: null,
      confirmed: true,
    })

    expect(controller.applyPlayerPositionUpdate).toHaveBeenCalledTimes(1)
    expect(playerContainerMock.PlayerContainer.instances[0]!.showPosition).toHaveBeenCalledWith(
      change.position,
    )
  })

  it('leitet Ablehnungen an den passenden Controller weiter', () => {
    const { container } = createContainer()
    const controller = playerControllerMock.PlayerController.instances[0]!
    const fallback = new Position(0.1, 0.2)
    controller.applyPlayerMoveRejected.mockReturnValue(fallback)

    container.applyMoveRejected({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      position: null,
      reason: 'Conflict',
    })

    expect(controller.applyPlayerMoveRejected).toHaveBeenCalledTimes(1)
    expect(playerContainerMock.PlayerContainer.instances[0]!.showPosition).toHaveBeenCalledWith(
      fallback,
    )
  })

  it('meldet Startpositionen und fragt Start-Callouts für alle Spieler ab', () => {
    const { container } = createContainer()

    container.emitInitialPositions()
    container.requestInitialCallouts()

    for (const controller of playerControllerMock.PlayerController.instances) {
      expect(controller.emitInitialPosition).toHaveBeenCalledTimes(1)
      expect(controller.requestInitialCallout).toHaveBeenCalledTimes(1)
    }
  })

  it('zerstört alle PlayerContainer und den Container', () => {
    const { container } = createContainer()

    container.destroy()

    for (const playerContainer of playerContainerMock.PlayerContainer.instances) {
      expect(playerContainer.destroy).toHaveBeenCalledTimes(1)
    }

    expect(pixiMock.Container.instances[0]!.destroyCalls).toBe(1)
  })
})
