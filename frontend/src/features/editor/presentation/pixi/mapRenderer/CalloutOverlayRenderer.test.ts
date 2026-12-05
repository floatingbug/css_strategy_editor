import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MapArea } from '../../../domain/entities/MapArea'
import { Position } from '../../../domain/value-objects/Position'
import { MapViewport } from './MapViewport'

const pixiMock = vi.hoisted(() => {
  class Container {
    static instances: Container[] = []

    readonly addChild = vi.fn()
    readonly removeChild = vi.fn()
    readonly destroy = vi.fn()
    visible = true

    constructor() {
      Container.instances.push(this)
    }
  }

  class Graphics {
    static instances: Graphics[] = []

    readonly clear = vi.fn()
    readonly poly = vi.fn()
    readonly fill = vi.fn()
    readonly stroke = vi.fn()
    readonly cut = vi.fn()
    readonly destroy = vi.fn()

    constructor() {
      Graphics.instances.push(this)
    }
  }

  class Text {
    static instances: Text[] = []

    readonly text: string
    readonly style: Record<string, unknown>
    readonly anchor = { set: vi.fn() }
    readonly position = { set: vi.fn() }
    readonly destroy = vi.fn()
    visible = true
    width = 40
    height = 12

    constructor(options: { text: string; style?: Record<string, unknown> }) {
      this.text = options.text
      this.style = { ...options.style }
      Text.instances.push(this)
    }
  }

  return { Container, Graphics, Text }
})

vi.mock('pixi.js', () => ({
  Container: pixiMock.Container,
  Graphics: pixiMock.Graphics,
  Text: pixiMock.Text,
}))

import { CalloutOverlayRenderer } from './CalloutOverlayRenderer'

function area(id: string, name: string, points: readonly (readonly [number, number])[]): MapArea {
  return new MapArea(id, name, [
    {
      exterior: points.map(([x, y]) => new Position(x, y)),
      holes: [],
    },
  ])
}

function isInside(point: { x: number; y: number }, polygon: readonly { x: number; y: number }[]) {
  let inside = false

  for (
    let index = 0, previousIndex = polygon.length - 1;
    index < polygon.length;
    previousIndex = index++
  ) {
    const current = polygon[index]!
    const previous = polygon[previousIndex]!
    const crossesRay =
      current.y > point.y !== previous.y > point.y &&
      point.x <
        ((previous.x - current.x) * (point.y - current.y)) / (previous.y - current.y) + current.x

    if (crossesRay) {
      inside = !inside
    }
  }

  return inside
}

const square = area('a', 'A Site', [
  [0.1, 0.1],
  [0.3, 0.1],
  [0.3, 0.3],
  [0.1, 0.3],
])

describe('CalloutOverlayRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Container.instances = []
    pixiMock.Graphics.instances = []
    pixiMock.Text.instances = []
  })

  it('erzeugt aus MapArea.polygons ein geschlossenes Polygon', () => {
    const renderer = new CalloutOverlayRenderer([square])
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    renderer.render(viewport)

    const graphics = pixiMock.Graphics.instances[0]!

    expect(graphics.poly).toHaveBeenCalledWith([100, 100, 300, 100, 300, 300, 100, 300], true)
    expect(graphics.fill).toHaveBeenCalled()
    expect(graphics.stroke).toHaveBeenCalled()
    expect(renderer.displayObject.visible).toBe(true)
  })

  it('rechnet alle Punkte über dieselbe MapViewport-Transformation um', () => {
    const fullMap = area('full', 'Full', [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
    const renderer = new CalloutOverlayRenderer([fullMap])
    const viewport = new MapViewport(1600, 900, 2048, 2048)

    renderer.render(viewport)

    expect(pixiMock.Graphics.instances[0]!.poly).toHaveBeenCalledWith(
      [350, 0, 1250, 0, 1250, 900, 350, 900],
      true,
    )
  })

  it('stellt mehrere Callouts mit ihren Namen dar', () => {
    const second = area('b', 'B Site', [
      [0.5, 0.5],
      [0.7, 0.5],
      [0.7, 0.7],
      [0.5, 0.7],
    ])
    const renderer = new CalloutOverlayRenderer([square, second])

    renderer.render(new MapViewport(1000, 1000, 2048, 2048))

    const graphics = pixiMock.Graphics.instances[0]!

    expect(graphics.poly).toHaveBeenCalledTimes(2)
    expect(graphics.fill).toHaveBeenCalledTimes(2)
    expect(graphics.stroke).toHaveBeenCalledTimes(2)
    expect(pixiMock.Text.instances.map((label) => label.text)).toEqual(['A Site', 'B Site'])
  })

  it('verarbeitet ein leeres areas-Array ohne Fehler', () => {
    const renderer = new CalloutOverlayRenderer([])

    expect(() => renderer.render(new MapViewport(1000, 1000, 2048, 2048))).not.toThrow()

    const graphics = pixiMock.Graphics.instances[0]!

    expect(graphics.poly).not.toHaveBeenCalled()
    expect(graphics.fill).not.toHaveBeenCalled()
    expect(graphics.stroke).not.toHaveBeenCalled()
    expect(renderer.displayObject.visible).toBe(true)
  })

  it('aktualisiert die Polygonpositionen bei Resize', () => {
    const fullMap = area('full', 'Full', [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
    const renderer = new CalloutOverlayRenderer([fullMap])
    const graphics = pixiMock.Graphics.instances[0]!

    renderer.render(new MapViewport(800, 450, 2048, 2048))
    renderer.render(new MapViewport(600, 600, 2048, 2048))

    expect(graphics.clear).toHaveBeenCalledTimes(2)
    expect(graphics.poly).toHaveBeenLastCalledWith([0, 0, 600, 0, 600, 600, 0, 600], true)
    expect(pixiMock.Graphics.instances).toHaveLength(1)
    expect(pixiMock.Text.instances).toHaveLength(1)
  })

  it('positioniert die Beschriftung auch bei konkaven Polygonen im Inneren', () => {
    const uShape = area('u', 'U Site', [
      [0, 0],
      [1, 0],
      [1, 1],
      [0.7, 1],
      [0.7, 0.3],
      [0.3, 0.3],
      [0.3, 1],
      [0, 1],
    ])
    const renderer = new CalloutOverlayRenderer([uShape])
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    renderer.render(viewport)

    const label = pixiMock.Text.instances[0]!
    const position = label.position.set.mock.calls[0]!
    const normalized = viewport.screenToNormalized({ x: position[0]!, y: position[1]! })

    expect(isInside(normalized, uShape.polygons[0]!.exterior)).toBe(true)
  })

  it('hält Beschriftungen innerhalb der dargestellten Map', () => {
    const tiny = area('tiny', 'Tiny', [
      [0, 0],
      [0.01, 0],
      [0.01, 0.01],
      [0, 0.01],
    ])
    const renderer = new CalloutOverlayRenderer([tiny])

    renderer.render(new MapViewport(1000, 1000, 2048, 2048))

    const label = pixiMock.Text.instances[0]!

    expect(label.position.set).toHaveBeenCalledWith(20, 6)
  })

  it('zeichnet innere Löcher aus und verbirgt Labels in einem Loch', () => {
    const withHole = new MapArea('hole', 'Hole', [
      {
        exterior: [
          new Position(0, 0),
          new Position(0.6, 0),
          new Position(0.6, 0.6),
          new Position(0, 0.6),
        ],
        holes: [
          [
            new Position(0.2, 0.2),
            new Position(0.4, 0.2),
            new Position(0.4, 0.4),
            new Position(0.2, 0.4),
          ],
        ],
      },
    ])
    const renderer = new CalloutOverlayRenderer([withHole])

    renderer.render(new MapViewport(1000, 1000, 2048, 2048))

    const graphics = pixiMock.Graphics.instances[0]!
    const label = pixiMock.Text.instances[0]!

    expect(graphics.cut).toHaveBeenCalledTimes(1)
    expect(label.visible).toBe(false)
  })

  it('entfernt und zerstört Graphics, Labels und Container beim Aufräumen', () => {
    const renderer = new CalloutOverlayRenderer([square])

    renderer.render(new MapViewport(1000, 1000, 2048, 2048))
    renderer.destroy()

    expect(pixiMock.Graphics.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.Text.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(renderer.displayObject.destroy).toHaveBeenCalledTimes(1)
  })
})
