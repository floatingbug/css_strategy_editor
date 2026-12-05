import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Position } from '../../../domain/value-objects/Position'
import { MapViewport } from './MapViewport'

const graphicsMock = vi.hoisted(() => {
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

  return { Graphics }
})

vi.mock('pixi.js', () => ({ Graphics: graphicsMock.Graphics }))

import { PlayerMarkerRenderer } from './PlayerMarkerRenderer'

describe('PlayerMarkerRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    graphicsMock.Graphics.instances = []
  })

  it('zeichnet den Marker an der projizierten Spielerposition', () => {
    const renderer = new PlayerMarkerRenderer()
    const position = new Position(0.5, 0.5)
    const viewport = new MapViewport(1000, 1000, 2048, 2048)

    renderer.render(position, viewport)

    const graphics = graphicsMock.Graphics.instances[0]!

    expect(graphics.visible).toBe(true)
    expect(graphics.circle).toHaveBeenNthCalledWith(1, 500, 500, 12)
    expect(graphics.circle).toHaveBeenNthCalledWith(2, 500, 500, 10)
    expect(graphics.fill).toHaveBeenCalledTimes(2)
    expect(graphics.stroke).toHaveBeenCalledTimes(1)
  })

  it('aktualisiert Position und Radius nach einem Resize', () => {
    const renderer = new PlayerMarkerRenderer()
    const position = new Position(0.25, 0.75)

    renderer.render(position, new MapViewport(1000, 1000, 2048, 2048))
    renderer.render(position, new MapViewport(600, 600, 2048, 2048))

    const graphics = graphicsMock.Graphics.instances[0]!

    expect(graphics.circle).toHaveBeenLastCalledWith(150, 450, 6)
    expect(graphics.clear).toHaveBeenCalledTimes(2)
  })

  it('verbirgt den Marker ohne Spielerposition', () => {
    const renderer = new PlayerMarkerRenderer()

    renderer.render(null, new MapViewport(1000, 1000, 2048, 2048))

    const graphics = graphicsMock.Graphics.instances[0]!

    expect(graphics.visible).toBe(false)
    expect(graphics.clear).toHaveBeenCalledTimes(1)
    expect(graphics.circle).not.toHaveBeenCalled()
  })

  it('zerstört die Graphics-Ressource', () => {
    const renderer = new PlayerMarkerRenderer()

    renderer.destroy()

    expect(graphicsMock.Graphics.instances[0]!.destroy).toHaveBeenCalledTimes(1)
  })
})
