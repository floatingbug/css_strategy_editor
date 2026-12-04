import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import type { PixiApp } from '../PixiApp'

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

const overlayMock = vi.hoisted(() => {
  const render = vi.fn()
  const destroy = vi.fn()

  class CalloutOverlayRenderer {
    static instances: CalloutOverlayRenderer[] = []

    readonly displayObject = { kind: 'callout-overlay' }
    readonly areas: unknown
    readonly render = render
    readonly destroy = destroy

    constructor(areas: unknown) {
      this.areas = areas
      CalloutOverlayRenderer.instances.push(this)
    }
  }

  return { CalloutOverlayRenderer, render, destroy }
})

vi.mock('pixi.js', () => ({ Assets: pixiMock.Assets, Sprite: pixiMock.Sprite }))
vi.mock('./CalloutOverlayRenderer', () => ({
  CalloutOverlayRenderer: overlayMock.CalloutOverlayRenderer,
}))

import { MapRenderer } from './MapRenderer'

const map: MapDefinition = {
  id: 'de_mirage',
  name: 'Mirage',
  imagePath: '/maps/de_mirage.png',
  width: 2048,
  height: 2048,
  areas: [],
}

function createApp(width: number, height: number) {
  const stage = { addChild: vi.fn(), removeChild: vi.fn() }
  const screen = { width, height }
  const app = { stage, screen } as unknown as PixiApp

  return { app, stage, screen }
}

describe('MapRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Sprite.instances = []
    overlayMock.CalloutOverlayRenderer.instances = []
    pixiMock.assetsLoad.mockResolvedValue({ kind: 'texture' })
    pixiMock.assetsUnload.mockResolvedValue(undefined)
  })

  it('lädt das Radar-Bild und fügt Sprite sowie Callout-Overlay hinzu', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map)

    await renderer.mount()

    const sprite = pixiMock.Sprite.instances[0]!
    const overlay = overlayMock.CalloutOverlayRenderer.instances[0]!

    expect(pixiMock.assetsLoad).toHaveBeenCalledWith('/maps/de_mirage.png')
    expect(sprite.texture).toEqual({ kind: 'texture' })
    expect(overlay.areas).toBe(map.areas)
    expect(stage.addChild).toHaveBeenCalledWith(sprite, overlay.displayObject)
    expect(sprite.position.set).toHaveBeenCalledWith(175, 0)
    expect(sprite.setSize).toHaveBeenCalledWith(450, 450)
    expect(overlayMock.render).toHaveBeenCalledWith(renderer.viewport)
    expect(renderer.viewport.displayWidth).toBeCloseTo(450)
    expect(renderer.viewport.displayHeight).toBeCloseTo(450)
  })

  it('mountet das Radar nur einmal', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map)

    await renderer.mount()
    await renderer.mount()

    expect(pixiMock.assetsLoad).toHaveBeenCalledTimes(1)
    expect(stage.addChild).toHaveBeenCalledTimes(1)
    expect(overlayMock.render).toHaveBeenCalledTimes(1)
  })

  it('berechnet Position und Größe bei Resize neu', async () => {
    const { app, screen } = createApp(800, 450)
    const renderer = new MapRenderer(app, map)

    await renderer.mount()

    const sprite = pixiMock.Sprite.instances[0]!

    screen.width = 600
    screen.height = 600
    renderer.resize()

    expect(sprite.position.set).toHaveBeenLastCalledWith(0, 0)
    expect(sprite.setSize).toHaveBeenLastCalledWith(600, 600)
    expect(overlayMock.render).toHaveBeenLastCalledWith(renderer.viewport)
    expect(overlayMock.render).toHaveBeenCalledTimes(2)
    expect(renderer.viewport.offsetX).toBeCloseTo(0)
    expect(renderer.viewport.offsetY).toBeCloseTo(0)
  })

  it('entfernt und zerstört Sprite und Overlay beim Aufräumen', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map)

    await renderer.mount()

    const sprite = pixiMock.Sprite.instances[0]!
    const overlay = overlayMock.CalloutOverlayRenderer.instances[0]!

    renderer.destroy()

    expect(stage.removeChild).toHaveBeenCalledWith(sprite)
    expect(stage.removeChild).toHaveBeenCalledWith(overlay.displayObject)
    expect(sprite.destroy).toHaveBeenCalledTimes(1)
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_mirage.png')
  })

  it('fügt nach einem Destroy während des Ladens kein Sprite hinzu', async () => {
    let resolveTexture: (value: unknown) => void = () => {}

    pixiMock.assetsLoad.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveTexture = resolve
      }),
    )

    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map)
    const mounting = renderer.mount()

    renderer.destroy()
    resolveTexture({ kind: 'texture' })
    await mounting

    expect(stage.addChild).not.toHaveBeenCalled()
    expect(overlayMock.render).not.toHaveBeenCalled()
    expect(pixiMock.Sprite.instances).toHaveLength(0)
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_mirage.png')
  })

  it('lädt nach einem vorherigen Destroy nichts mehr', async () => {
    const { app } = createApp(800, 450)
    const renderer = new MapRenderer(app, map)

    renderer.destroy()
    await renderer.mount()

    expect(pixiMock.assetsLoad).not.toHaveBeenCalled()
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
  })
})
