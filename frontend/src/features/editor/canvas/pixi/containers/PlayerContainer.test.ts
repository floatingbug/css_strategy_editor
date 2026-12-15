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

import { PlayerContainer } from './PlayerContainer'

const viewport = new MapViewport(800, 450, 2048, 2048)

function pointerEvent(x: number, y: number, button = 0, ctrlKey = false): FederatedPointerEvent {
  return {
    global: new pixiMock.Point(x, y),
    button,
    ctrlKey,
    stopPropagation: vi.fn(),
  } as unknown as FederatedPointerEvent
}

function createController({
  playerName = 'Entry',
  playerColor = '#f59e0b',
}: { playerName?: string; playerColor?: string } = {}) {
  const previewMove = vi.fn().mockReturnValue(new Position(0.5, 0.5))
  const commitMove = vi.fn()
  const getPosition = vi.fn<() => Position | null>().mockReturnValue(null)
  const controller = {
    playerName,
    playerColor,
    previewMove,
    commitMove,
    getPosition,
  } as unknown as PlayerController

  return { controller, previewMove, commitMove, getPosition }
}

describe('PlayerContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Point.instances = []
    pixiMock.Container.instances = []
    pixiMock.Graphics.instances = []
    pixiMock.Text.instances = []
  })

  it('erstellt einen zunächst unsichtbaren, interaktiven Marker mit Namen', () => {
    const { controller } = createController()
    const container = new PlayerContainer(controller)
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

  it('zeichnet den Marker in der Spielerfarbe', () => {
    const { controller } = createController({ playerColor: '#38bdf8' })
    new PlayerContainer(controller)
    const marker = pixiMock.Graphics.instances[0]!

    expect(marker.fill).toHaveBeenCalledWith({ color: 0x38bdf8, alpha: 1 })
  })

  it('aktualisiert die Markerfarbe', () => {
    const { controller } = createController()
    const container = new PlayerContainer(controller)
    const marker = pixiMock.Graphics.instances[0]!

    marker.fill.mockClear()
    marker.clear.mockClear()
    container.setColor('#34d399')

    expect(marker.clear).toHaveBeenCalledTimes(1)
    expect(marker.fill).toHaveBeenCalledWith({ color: 0x34d399, alpha: 1 })
  })

  it('fällt bei einer ungültigen Farbe auf Orange zurück', () => {
    const { controller } = createController({ playerColor: 'blue' })
    new PlayerContainer(controller)
    const marker = pixiMock.Graphics.instances[0]!

    expect(marker.fill).toHaveBeenCalledWith({ color: 0xf59e0b, alpha: 1 })
  })

  it('zeigt den Spielernamen oberhalb des Markers', () => {
    const { controller } = createController()
    new PlayerContainer(controller)
    const nameLabel = pixiMock.Text.instances[0]!

    expect(nameLabel.text).toBe('Entry')
    expect(nameLabel.anchor.set).toHaveBeenCalledWith(0.5, 1)
    expect(nameLabel.y).toBe(-18)
    expect(nameLabel.eventMode).toBe('static')
  })

  it('rendert ohne Spielernamen kein Label', () => {
    const { controller } = createController({ playerName: '   ' })
    const container = new PlayerContainer(controller)

    expect(pixiMock.Text.instances).toHaveLength(0)
    expect(container.children).toEqual([pixiMock.Graphics.instances[0]])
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

  it('platziert den Spieler über Vorschau und Commit', () => {
    const { controller, previewMove, commitMove } = createController()
    const container = new PlayerContainer(controller)
    const point = new pixiMock.Point(300, 200) as unknown as PixiPoint

    container.layout(viewport)
    container.placeAt(point)

    expect(previewMove).toHaveBeenCalledWith(point, viewport)
    expect(commitMove).toHaveBeenCalledWith(point, viewport)
    expect(container.position.x).toBe(400)
    expect(container.position.y).toBe(225)
    expect(container.visible).toBe(true)
  })

  it('verschiebt den Marker beim Draggen optimistisch', () => {
    const { controller, previewMove, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    previewMove.mockReturnValue(new Position(0.6, 0.7))
    const container = new PlayerContainer(controller)

    container.layout(viewport)

    const handlers = pixiMock.Container.instances[0]!.handlers
    handlers.get('pointerdown')!(pointerEvent(410, 230))
    handlers.get('globalpointermove')!(pointerEvent(450, 250))

    expect(previewMove).toHaveBeenCalledWith(expect.objectContaining({ x: 440, y: 245 }), viewport)
    expect(container.position.x).toBe(445)
    expect(container.position.y).toBe(315)

    handlers.get('pointerup')!(pointerEvent(450, 250))

    expect(commitMove).toHaveBeenCalledWith(expect.objectContaining({ x: 440, y: 245 }), viewport)
  })

  it('startet mit Strg keinen Drag, damit die Map verschoben werden kann', () => {
    const { controller, previewMove, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    pixiMock.Container.instances[0]!.handlers.get('pointerdown')!(pointerEvent(410, 230, 0, true))
    pixiMock.Container.instances[0]!.handlers.get('globalpointermove')!(
      pointerEvent(450, 250, 0, true),
    )
    pixiMock.Container.instances[0]!.handlers.get('pointerup')!(pointerEvent(450, 250))

    expect(previewMove).not.toHaveBeenCalled()
    expect(commitMove).not.toHaveBeenCalled()
    expect(container.position.x).toBe(400)
    expect(container.position.y).toBe(225)
  })

  it('ignoriert Bewegungen ohne aktiven Drag', () => {
    const { controller, previewMove } = createController()
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    pixiMock.Container.instances[0]!.handlers.get('globalpointermove')!(pointerEvent(450, 250))

    expect(previewMove).not.toHaveBeenCalled()
  })

  it('committet nur, wenn der Drag die Position verändert hat', () => {
    const { controller, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    pixiMock.Container.instances[0]!.handlers.get('pointerdown')!(pointerEvent(410, 230))
    pixiMock.Container.instances[0]!.handlers.get('pointerup')!(pointerEvent(410, 230))

    expect(commitMove).not.toHaveBeenCalled()
  })

  it('wählt den Spieler bei einem Klick ohne Drag aus', () => {
    const { controller, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const onSelect = vi.fn()
    const container = new PlayerContainer(controller, onSelect)

    container.layout(viewport)
    pixiMock.Container.instances[0]!.handlers.get('pointerdown')!(pointerEvent(410, 230))
    pixiMock.Container.instances[0]!.handlers.get('pointerup')!(pointerEvent(410, 230))

    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(commitMove).not.toHaveBeenCalled()
  })

  it('wählt beim Draggen nicht aus', () => {
    const { controller, commitMove, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const onSelect = vi.fn()
    const container = new PlayerContainer(controller, onSelect)

    container.layout(viewport)
    pixiMock.Container.instances[0]!.handlers.get('pointerdown')!(pointerEvent(410, 230))
    pixiMock.Container.instances[0]!.handlers.get('globalpointermove')!(pointerEvent(450, 250))
    pixiMock.Container.instances[0]!.handlers.get('pointerup')!(pointerEvent(450, 250))

    expect(commitMove).toHaveBeenCalledTimes(1)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('setzt den Marker auf eine Serverposition', () => {
    const { controller } = createController()
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    container.showPosition(new Position(0.25, 0.75))

    expect(container.position.x).toBeCloseTo(287.5)
    expect(container.position.y).toBeCloseTo(337.5)
    expect(container.visible).toBe(true)
  })

  it('blendet den Marker ohne Serverposition aus', () => {
    const { controller, getPosition } = createController()
    getPosition.mockReturnValue(new Position(0.5, 0.5))
    const container = new PlayerContainer(controller)

    container.layout(viewport)
    container.showPosition(null)

    expect(container.visible).toBe(false)
  })

  it('entfernt die Events und zerstört Marker und Namen beim Aufräumen', () => {
    const { controller } = createController()
    const container = new PlayerContainer(controller)
    const nameLabel = pixiMock.Text.instances[0]!

    container.destroy()

    expect(pixiMock.Container.instances[0]!.handlers.size).toBe(0)
    expect(pixiMock.Graphics.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(nameLabel.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.Container.instances[0]!.destroyCalls).toBe(1)
  })
})
