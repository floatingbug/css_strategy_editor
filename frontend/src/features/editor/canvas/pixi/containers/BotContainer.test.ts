import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FederatedPointerEvent, Point as PixiPoint } from 'pixi.js'

import type { BotController } from '../../../interface-adapters/controllers/BotController'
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

    readonly rect = vi.fn(function (this: Graphics) {
      return this
    })
    readonly fill = vi.fn(function (this: Graphics) {
      return this
    })
    readonly stroke = vi.fn(function (this: Graphics) {
      return this
    })
    readonly clear = vi.fn()
    readonly destroy = vi.fn()

    constructor() {
      Graphics.instances.push(this)
    }
  }

  class Text {
    static instances: Text[] = []

    readonly text: string
    readonly style: unknown
    readonly anchor = { set: vi.fn() }
    y = 0
    eventMode = 'passive'
    readonly destroy = vi.fn()

    constructor(options: { text: string; style: unknown }) {
      this.text = options.text
      this.style = options.style
      Text.instances.push(this)
    }
  }

  return { Point, Container, Graphics, Text }
})

vi.mock('pixi.js', () => ({
  Point: pixiMock.Point,
  Container: pixiMock.Container,
  Graphics: pixiMock.Graphics,
  Text: pixiMock.Text,
}))

import { BotContainer } from './BotContainer'

const viewport = new MapViewport(800, 450, 2048, 2048)

function pointerEvent(x: number, y: number, button = 0, ctrlKey = false): FederatedPointerEvent {
  return {
    global: new pixiMock.Point(x, y),
    button,
    ctrlKey,
    stopPropagation: vi.fn(),
  } as unknown as FederatedPointerEvent
}

function createController({ name = 'Enemy 1' }: { name?: string } = {}) {
  const previewMove = vi.fn().mockReturnValue(new Position(0.5, 0.5))
  const commitMove = vi.fn()
  const getPosition = vi.fn<() => Position | null>().mockReturnValue(null)
  const controller = {
    botId: 'bot-1',
    botName: name,
    previewMove,
    commitMove,
    getPosition,
  } as unknown as BotController

  return { controller, previewMove, commitMove, getPosition }
}

describe('BotContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Point.instances = []
    pixiMock.Container.instances = []
    pixiMock.Graphics.instances = []
    pixiMock.Text.instances = []
  })

  it('erstellt einen zunächst unsichtbaren, interaktiven Marker mit Namen', () => {
    const { controller } = createController()
    const container = new BotContainer(controller)
    const marker = pixiMock.Graphics.instances[0]!
    const nameLabel = pixiMock.Text.instances[0]!

    expect(container.children).toEqual([marker, nameLabel])
    expect(container.visible).toBe(false)
    expect(container.eventMode).toBe('static')
    expect(container.cursor).toBe('pointer')
    expect(pixiMock.Container.instances[0]!.handlers.has('pointerdown')).toBe(true)
    expect(pixiMock.Container.instances[0]!.handlers.has('globalpointermove')).toBe(true)
    expect(pixiMock.Container.instances[0]!.handlers.has('pointerup')).toBe(true)
    expect(pixiMock.Container.instances[0]!.handlers.has('pointerupoutside')).toBe(true)
  })

  it('zeichnet den Marker als rotes Quadrat', () => {
    const { controller } = createController()
    new BotContainer(controller)
    const marker = pixiMock.Graphics.instances[0]!

    expect(marker.fill).toHaveBeenCalledWith({ color: 0xef4444, alpha: 1 })
  })

  it('zeigt den Bot-Namen oberhalb des Markers', () => {
    const { controller } = createController({ name: 'Enemy 2' })
    new BotContainer(controller)
    const nameLabel = pixiMock.Text.instances[0]!

    expect(nameLabel.text).toBe('Enemy 2')
    expect(nameLabel.anchor.set).toHaveBeenCalledWith(0.5, 1)
    expect(nameLabel.y).toBe(-16)
  })

  it('rendert ohne Bot-Namen kein Label', () => {
    const { controller } = createController({ name: '   ' })
    const container = new BotContainer(controller)

    expect(pixiMock.Text.instances).toHaveLength(0)
    expect(container.children).toEqual([pixiMock.Graphics.instances[0]])
  })

  it('positioniert sich aus der Controller-Position', () => {
    const { controller, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const container = new BotContainer(controller)

    container.layout(viewport)

    expect(container.position.x).toBeCloseTo(400)
    expect(container.position.y).toBeCloseTo(225)
    expect(container.visible).toBe(true)
  })

  it('bleibt unsichtbar, solange der Bot unplatziert ist', () => {
    const { controller } = createController()
    const container = new BotContainer(controller)

    container.layout(viewport)
    container.showPosition(null)

    expect(container.visible).toBe(false)
  })

  it('platziert den Bot über Vorschau und Commit', () => {
    const { controller, previewMove, commitMove } = createController()
    const container = new BotContainer(controller)
    const point = new pixiMock.Point(300, 200) as unknown as PixiPoint

    container.layout(viewport)
    container.placeAt(point)

    expect(previewMove).toHaveBeenCalledWith(point, viewport)
    expect(commitMove).toHaveBeenCalledWith(point, viewport)
    expect(container.position.x).toBe(400)
    expect(container.position.y).toBe(225)
    expect(container.visible).toBe(true)
  })

  it('verschiebt den Marker beim Draggen optimistisch und committet beim Loslassen', () => {
    const { controller, previewMove, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    previewMove.mockReturnValue(new Position(0.6, 0.7))
    const container = new BotContainer(controller)

    container.layout(viewport)

    const handlers = pixiMock.Container.instances[0]!.handlers

    handlers.get('pointerdown')!(pointerEvent(400, 225))
    handlers.get('globalpointermove')!(pointerEvent(450, 250))

    expect(previewMove).toHaveBeenCalledWith(expect.anything(), viewport)
    expect(container.position.x).toBeCloseTo(445)
    expect(container.position.y).toBeCloseTo(315)

    handlers.get('pointerup')!(pointerEvent(450, 250))

    expect(commitMove).toHaveBeenCalledWith(expect.anything(), viewport)
  })

  it('startet mit Strg keinen Drag, damit die Map verschoben werden kann', () => {
    const { controller, previewMove, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const container = new BotContainer(controller)

    container.layout(viewport)
    const handlers = pixiMock.Container.instances[0]!.handlers

    handlers.get('pointerdown')!(pointerEvent(400, 225, 0, true))
    handlers.get('globalpointermove')!(pointerEvent(450, 250, 0, true))
    handlers.get('pointerup')!(pointerEvent(450, 250))

    expect(previewMove).not.toHaveBeenCalled()
    expect(commitMove).not.toHaveBeenCalled()
    expect(container.position.x).toBe(400)
    expect(container.position.y).toBe(225)
  })

  it('committet ohne Bewegung nichts beim Klick', () => {
    const { controller, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const container = new BotContainer(controller)

    container.layout(viewport)

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(400, 225))
    handlers.get('pointerup')!(pointerEvent(400, 225))

    expect(commitMove).not.toHaveBeenCalled()
  })

  it('zerstört Marker und Label', () => {
    const { controller } = createController()
    const container = new BotContainer(controller)
    const marker = pixiMock.Graphics.instances[0]!
    const nameLabel = pixiMock.Text.instances[0]!

    container.destroy()

    expect(marker.destroy).toHaveBeenCalledTimes(1)
    expect(nameLabel.destroy).toHaveBeenCalledTimes(1)
  })
})
