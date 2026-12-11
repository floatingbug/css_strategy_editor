import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FederatedPointerEvent, Point as PixiPoint } from 'pixi.js'

import type { PlayerController } from '../../../interface-adapters/controllers/PlayerController'
import { Position } from '../../../domain/valueObjects/Position'
import { MapViewport } from '../MapViewport'

const pixiMock = vi.hoisted(() => {
  class Point {
    static instances: Point[] = []

    constructor(
      public x = 0,
      public y = 0,
    ) {
      Point.instances.push(this)
    }

    set(x: number, y: number): void {
      this.x = x
      this.y = y
    }

    clone(): Point {
      return new Point(this.x, this.y)
    }
  }

  class Container {
    static instances: Container[] = []

    visible = true
    cursor = ''
    eventMode = 'passive'
    readonly position = new Point()
    parent: Container | null = null
    children: unknown[] = []
    handlers = new Map<string, (event: unknown) => void>()
    destroyCalls = 0

    constructor() {
      Container.instances.push(this)
    }

    addChild(...children: Container[]): this {
      for (const child of children) {
        child.parent = this
      }

      this.children.push(...children)
      return this
    }

    toLocal(point: Point): Point {
      return new Point(point.x, point.y)
    }

    on(event: string, handler: (event: unknown) => void): this {
      this.handlers.set(event, handler)
      return this
    }

    off(event: string, handler: (event: unknown) => void): this {
      if (this.handlers.get(event) === handler) {
        this.handlers.delete(event)
      }

      return this
    }

    destroy(): void {
      this.destroyCalls += 1
    }
  }

  class Graphics {
    static instances: Graphics[] = []

    readonly circle = vi.fn(function (this: Graphics) {
      return this
    })
    readonly fill = vi.fn(function (this: Graphics) {
      return this
    })
    readonly stroke = vi.fn(function (this: Graphics) {
      return this
    })
    readonly destroy = vi.fn()

    constructor() {
      Graphics.instances.push(this)
    }
  }

  return { Point, Container, Graphics }
})

vi.mock('pixi.js', () => ({
  Point: pixiMock.Point,
  Container: pixiMock.Container,
  Graphics: pixiMock.Graphics,
}))

import { PlayerContainer } from './PlayerContainer'

const viewport = new MapViewport(800, 450, 2048, 2048)

function pointerEvent(x: number, y: number, button = 0): FederatedPointerEvent {
  return {
    global: new pixiMock.Point(x, y),
    button,
    stopPropagation: vi.fn(),
  } as unknown as FederatedPointerEvent
}

function createController() {
  const movePlayer = vi.fn()
  const getPosition = vi.fn<() => Position | null>().mockReturnValue(null)
  const controller = {
    movePlayer,
    getPosition,
  } as unknown as PlayerController

  return { controller, movePlayer, getPosition }
}

describe('PlayerContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Point.instances = []
    pixiMock.Container.instances = []
    pixiMock.Graphics.instances = []
  })

  it('erstellt einen zunächst unsichtbaren, interaktiven Marker', () => {
    const { controller } = createController()
    const container = new PlayerContainer(controller)
    const marker = pixiMock.Graphics.instances[0]!

    expect(container.children).toEqual([marker])
    expect(container.visible).toBe(false)
    expect(container.eventMode).toBe('static')
    expect(container.cursor).toBe('pointer')
    expect(pixiMock.Container.instances[0]!.handlers.has('pointerdown')).toBe(true)
    expect(pixiMock.Container.instances[0]!.handlers.has('globalpointermove')).toBe(true)
    expect(pixiMock.Container.instances[0]!.handlers.has('pointerup')).toBe(true)
    expect(pixiMock.Container.instances[0]!.handlers.has('pointerupoutside')).toBe(true)
  })

  it('positioniert sich aus der gespeicherten Controller-Position', () => {
    const { controller, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const container = new PlayerContainer(controller)

    container.layout(viewport)

    expect(container.position.x).toBeCloseTo(400)
    expect(container.position.y).toBeCloseTo(225)
    expect(container.visible).toBe(true)
  })

  it('bleibt unsichtbar, solange der Controller keine Position hat', () => {
    const { controller } = createController()
    const container = new PlayerContainer(controller)

    container.layout(viewport)

    expect(container.visible).toBe(false)
  })

  it('platziert den Spieler über den Controller', () => {
    const { controller, movePlayer } = createController()
    movePlayer.mockReturnValue(new pixiMock.Point(300, 200))
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    container.placeAt(new pixiMock.Point(300, 200) as unknown as PixiPoint)

    expect(movePlayer).toHaveBeenCalledWith(expect.objectContaining({ x: 300, y: 200 }), viewport)
    expect(container.position.x).toBe(300)
    expect(container.position.y).toBe(200)
    expect(container.visible).toBe(true)
  })

  it('verschiebt den Marker beim Draggen über den Controller', () => {
    const { controller, movePlayer, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    movePlayer.mockReturnValue(new pixiMock.Point(440, 245))
    const container = new PlayerContainer(controller)

    container.layout(viewport)

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(410, 230))
    handlers.get('globalpointermove')!(pointerEvent(450, 250))

    expect(movePlayer).toHaveBeenCalledWith(expect.objectContaining({ x: 440, y: 245 }), viewport)
    expect(container.position.x).toBe(440)
    expect(container.position.y).toBe(245)
  })

  it('ignoriert Bewegungen ohne aktiven Drag', () => {
    const { controller, movePlayer } = createController()
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    pixiMock.Container.instances[0]!.handlers.get('globalpointermove')!(pointerEvent(450, 250))

    expect(movePlayer).not.toHaveBeenCalled()
  })

  it('beendet den Drag bei Pointerup', () => {
    const { controller, movePlayer, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    movePlayer.mockReturnValue(new pixiMock.Point(440, 245))
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    pixiMock.Container.instances[0]!.handlers.get('pointerdown')!(pointerEvent(410, 230))
    pixiMock.Container.instances[0]!.handlers.get('pointerup')!(pointerEvent(410, 230))
    pixiMock.Container.instances[0]!.handlers.get('globalpointermove')!(pointerEvent(450, 250))

    expect(movePlayer).toHaveBeenCalledTimes(0)
  })

  it('entfernt die Events und zerstört den Marker beim Aufräumen', () => {
    const { controller } = createController()
    const container = new PlayerContainer(controller)

    container.destroy()

    expect(pixiMock.Container.instances[0]!.handlers.size).toBe(0)
    expect(pixiMock.Graphics.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.Container.instances[0]!.destroyCalls).toBe(1)
  })
})
