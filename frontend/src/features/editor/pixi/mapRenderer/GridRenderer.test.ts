import { beforeEach, describe, expect, it, vi } from 'vitest'

const pixiMock = vi.hoisted(() => {
  class Graphics {
    static instances: Graphics[] = []

    readonly clear = vi.fn().mockReturnThis()
    readonly moveTo = vi.fn().mockReturnThis()
    readonly lineTo = vi.fn().mockReturnThis()
    readonly stroke = vi.fn().mockReturnThis()
    readonly destroy = vi.fn()

    constructor() {
      Graphics.instances.push(this)
    }
  }

  return { Graphics }
})

vi.mock('pixi.js', () => ({ Graphics: pixiMock.Graphics }))

import { GridRenderer } from './GridRenderer'

describe('GridRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Graphics.instances = []
  })

  it('zeichnet vertikale und horizontale Linien', () => {
    const renderer = new GridRenderer()

    renderer.render(400, 200)

    const graphics = pixiMock.Graphics.instances[0]!

    expect(graphics.clear).toHaveBeenCalledTimes(1)
    expect(graphics.moveTo).toHaveBeenCalledTimes(9)
    expect(graphics.lineTo).toHaveBeenCalledTimes(9)
    expect(graphics.stroke).toHaveBeenCalledWith({ width: 1, color: 0x243247, alpha: 0.8 })
  })

  it('zeichnet bei jeder Größenänderung neu', () => {
    const renderer = new GridRenderer()

    renderer.render(400, 200)
    renderer.render(800, 400)

    const graphics = pixiMock.Graphics.instances[0]!

    expect(graphics.clear).toHaveBeenCalledTimes(2)
    expect(graphics.moveTo).toHaveBeenCalledTimes(27)
  })

  it('zeichnet auf zu kleinen Flächen keine Linien', () => {
    const renderer = new GridRenderer()

    renderer.render(32, 16)

    const graphics = pixiMock.Graphics.instances[0]!

    expect(graphics.moveTo).not.toHaveBeenCalled()
    expect(graphics.lineTo).not.toHaveBeenCalled()
    expect(graphics.stroke).toHaveBeenCalledTimes(1)
  })

  it('zerstört das eigene Graphics', () => {
    const renderer = new GridRenderer()

    renderer.destroy()

    expect(pixiMock.Graphics.instances[0]!.destroy).toHaveBeenCalledTimes(1)
  })
})
