import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Position } from '../../domain/valueObjects/Position'
import { MapViewport } from '../pixi/MapViewport'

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

  class Graphics {
    static instances: Graphics[] = []

    readonly clear = vi.fn()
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
    visible = true

    constructor() {
      Graphics.instances.push(this)
    }
  }

  return { Container, Graphics }
})

vi.mock('pixi.js', () => ({ Container: pixiMock.Container, Graphics: pixiMock.Graphics }))

import { PlayerContainer } from './PlayerContainer'

describe('PlayerContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Container.instances = []
    pixiMock.Graphics.instances = []
  })

  it('fügt einen zunächst unsichtbaren Marker hinzu', () => {
    const container = new PlayerContainer()
    const marker = pixiMock.Graphics.instances[0]!

    expect(container.children).toEqual([marker])
    expect(marker.visible).toBe(false)
  })

  it('zeichnet den Marker an der projizierten Spielerposition', () => {
    const container = new PlayerContainer()
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    container.render(new Position(0.5, 0.5), viewport)

    const marker = pixiMock.Graphics.instances[0]!

    expect(marker.visible).toBe(true)
    expect(marker.circle).toHaveBeenNthCalledWith(1, 500, 500, 12)
    expect(marker.circle).toHaveBeenNthCalledWith(2, 500, 500, 10)
    expect(marker.fill).toHaveBeenCalledTimes(2)
    expect(marker.stroke).toHaveBeenCalledTimes(1)
  })

  it('aktualisiert Position und Radius nach einem Resize', () => {
    const container = new PlayerContainer()
    const position = new Position(0.25, 0.75)

    container.render(position, new MapViewport(1000, 1000, 2048, 2048))
    container.layout(new MapViewport(600, 600, 2048, 2048))

    const marker = pixiMock.Graphics.instances[0]!

    expect(marker.circle).toHaveBeenLastCalledWith(150, 450, 6)
    expect(marker.clear).toHaveBeenCalledTimes(2)
  })

  it('verbirgt den Marker ohne Spielerposition', () => {
    const container = new PlayerContainer()

    container.render(null, new MapViewport(1000, 1000, 2048, 2048))

    const marker = pixiMock.Graphics.instances[0]!

    expect(marker.visible).toBe(false)
    expect(marker.clear).toHaveBeenCalledTimes(1)
    expect(marker.circle).not.toHaveBeenCalled()
  })

  it('zerstört den Marker und ruft super.destroy auf', () => {
    const container = new PlayerContainer()

    container.destroy()

    expect(pixiMock.Graphics.instances[0]!.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.Container.instances[0]!.destroyCalls).toBe(1)
  })
})
