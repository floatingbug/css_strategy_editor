import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Container } from 'pixi.js'

import { MapViewport } from './MapViewport'

const pixiMock = vi.hoisted(() => {
  const assetsLoad = vi.fn()
  const assetsUnload = vi.fn()

  class Sprite {
    static instances: Sprite[] = []

    readonly position = { set: vi.fn() }
    readonly setSize = vi.fn()
    readonly destroy = vi.fn()

    constructor(readonly texture: unknown) {
      Sprite.instances.push(this)
    }
  }

  return {
    assetsLoad,
    assetsUnload,
    Sprite,
    Assets: { load: assetsLoad, unload: assetsUnload },
  }
})

vi.mock('pixi.js', () => ({ Assets: pixiMock.Assets, Sprite: pixiMock.Sprite }))

import { RadarSpriteRenderer } from './RadarSpriteRenderer'

function createStage() {
  return { addChild: vi.fn(), removeChild: vi.fn() }
}

describe('RadarSpriteRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Sprite.instances = []
    pixiMock.assetsLoad.mockResolvedValue({ kind: 'texture' })
    pixiMock.assetsUnload.mockResolvedValue(undefined)
  })

  it('lädt das Radar-Bild und fügt ein Sprite hinzu', async () => {
    const stage = createStage()
    const renderer = new RadarSpriteRenderer('/maps/de_mirage.png')

    await renderer.mount(stage as unknown as Container)

    const sprite = pixiMock.Sprite.instances[0]!

    expect(pixiMock.assetsLoad).toHaveBeenCalledWith('/maps/de_mirage.png')
    expect(sprite.texture).toEqual({ kind: 'texture' })
    expect(stage.addChild).toHaveBeenCalledWith(sprite)
  })

  it('mountet das Sprite nur einmal', async () => {
    const stage = createStage()
    const renderer = new RadarSpriteRenderer('/maps/de_mirage.png')

    await renderer.mount(stage as unknown as Container)
    await renderer.mount(stage as unknown as Container)

    expect(pixiMock.assetsLoad).toHaveBeenCalledTimes(1)
    expect(stage.addChild).toHaveBeenCalledTimes(1)
  })

  it('berechnet Position und Größe über den MapViewport', async () => {
    const stage = createStage()
    const renderer = new RadarSpriteRenderer('/maps/de_mirage.png')

    await renderer.mount(stage as unknown as Container)

    const sprite = pixiMock.Sprite.instances[0]!

    renderer.layout(new MapViewport(800, 450, 2048, 2048))

    expect(sprite.position.set).toHaveBeenCalledWith(175, 0)
    expect(sprite.setSize).toHaveBeenCalledWith(450, 450)

    renderer.layout(new MapViewport(600, 600, 2048, 2048))

    expect(sprite.position.set).toHaveBeenLastCalledWith(0, 0)
    expect(sprite.setSize).toHaveBeenLastCalledWith(600, 600)
  })

  it('entfernt und zerstört das Sprite und entlädt die Textur', async () => {
    const stage = createStage()
    const renderer = new RadarSpriteRenderer('/maps/de_mirage.png')

    await renderer.mount(stage as unknown as Container)

    const sprite = pixiMock.Sprite.instances[0]!

    renderer.destroy()

    expect(stage.removeChild).toHaveBeenCalledWith(sprite)
    expect(sprite.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_mirage.png')
  })

  it('fügt nach einem Destroy während des Ladens kein Sprite hinzu', async () => {
    let resolveTexture: (value: unknown) => void = () => {}

    pixiMock.assetsLoad.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveTexture = resolve
      }),
    )

    const stage = createStage()
    const renderer = new RadarSpriteRenderer('/maps/de_mirage.png')
    const mounting = renderer.mount(stage as unknown as Container)

    renderer.destroy()
    resolveTexture({ kind: 'texture' })
    await mounting

    expect(stage.addChild).not.toHaveBeenCalled()
    expect(pixiMock.Sprite.instances).toHaveLength(0)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_mirage.png')
  })

  it('lädt nach einem vorherigen Destroy nichts mehr', async () => {
    const stage = createStage()
    const renderer = new RadarSpriteRenderer('/maps/de_mirage.png')

    renderer.destroy()
    await renderer.mount(stage as unknown as Container)

    expect(pixiMock.assetsLoad).not.toHaveBeenCalled()
  })
})
