import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MapViewport } from '../pixi/MapViewport'

const pixiMock = vi.hoisted(() => {
  const assetsLoad = vi.fn()
  const assetsUnload = vi.fn()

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
    Container,
    Sprite,
    assetsLoad,
    assetsUnload,
    Assets: { load: assetsLoad, unload: assetsUnload },
  }
})

vi.mock('pixi.js', () => ({
  Assets: pixiMock.Assets,
  Container: pixiMock.Container,
  Sprite: pixiMock.Sprite,
}))

import { MapContainer } from './MapContainer'

describe('MapContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Container.instances = []
    pixiMock.Sprite.instances = []
    pixiMock.assetsLoad.mockResolvedValue({ kind: 'texture' })
    pixiMock.assetsUnload.mockResolvedValue(undefined)
  })

  it('lädt das Radar-Bild und fügt ein Sprite hinzu', async () => {
    const container = new MapContainer('/maps/de_mirage.png')

    await container.mount()

    const sprite = pixiMock.Sprite.instances[0]!

    expect(pixiMock.assetsLoad).toHaveBeenCalledWith('/maps/de_mirage.png')
    expect(sprite.texture).toEqual({ kind: 'texture' })
    expect(container.children).toEqual([sprite])
  })

  it('mountet das Sprite nur einmal', async () => {
    const container = new MapContainer('/maps/de_mirage.png')

    await container.mount()
    await container.mount()

    expect(pixiMock.assetsLoad).toHaveBeenCalledTimes(1)
    expect(container.children).toHaveLength(1)
  })

  it('berechnet Position und Größe über den MapViewport', async () => {
    const container = new MapContainer('/maps/de_mirage.png')

    await container.mount()

    const sprite = pixiMock.Sprite.instances[0]!

    container.layout(new MapViewport(800, 450, 2048, 2048))

    expect(sprite.position.set).toHaveBeenCalledWith(175, 0)
    expect(sprite.setSize).toHaveBeenCalledWith(450, 450)

    container.layout(new MapViewport(600, 600, 2048, 2048))

    expect(sprite.position.set).toHaveBeenLastCalledWith(0, 0)
    expect(sprite.setSize).toHaveBeenLastCalledWith(600, 600)
  })

  it('zerstört das Sprite, entlädt die Textur und ruft super.destroy auf', async () => {
    const container = new MapContainer('/maps/de_mirage.png')

    await container.mount()

    const sprite = pixiMock.Sprite.instances[0]!

    container.destroy()

    expect(sprite.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_mirage.png')
    expect(pixiMock.Container.instances[0]!.destroyCalls).toBe(1)
  })

  it('fügt nach einem Destroy während des Ladens kein Sprite hinzu', async () => {
    let resolveTexture: (value: unknown) => void = () => {}

    pixiMock.assetsLoad.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveTexture = resolve
      }),
    )

    const container = new MapContainer('/maps/de_mirage.png')
    const mounting = container.mount()

    container.destroy()
    resolveTexture({ kind: 'texture' })
    await mounting

    expect(pixiMock.Sprite.instances).toHaveLength(0)
    expect(container.children).toHaveLength(0)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_mirage.png')
  })

  it('lädt nach einem vorherigen Destroy nichts mehr', async () => {
    const container = new MapContainer('/maps/de_mirage.png')

    container.destroy()
    await container.mount()

    expect(pixiMock.assetsLoad).not.toHaveBeenCalled()
  })
})
