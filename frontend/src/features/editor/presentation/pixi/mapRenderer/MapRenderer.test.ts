import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import { Player } from '../../../domain/entities/Player'
import { Position } from '../../../domain/value-objects/Position'
import type { MapController } from '../../../interface-adapters/controllers/MapController'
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

const markerMock = vi.hoisted(() => {
  const render = vi.fn()
  const destroy = vi.fn()

  class PlayerMarkerRenderer {
    static instances: PlayerMarkerRenderer[] = []

    readonly displayObject = { kind: 'player-marker' }
    readonly render = render
    readonly destroy = destroy

    constructor() {
      PlayerMarkerRenderer.instances.push(this)
    }
  }

  return { PlayerMarkerRenderer, render, destroy }
})

const interactionMock = vi.hoisted(() => {
  const attach = vi.fn()
  const destroy = vi.fn()

  class PixiMapController {
    static instances: PixiMapController[] = []

    readonly controller: unknown
    readonly attach = attach
    readonly destroy = destroy

    constructor(_app: unknown, controller: unknown) {
      this.controller = controller
      PixiMapController.instances.push(this)
    }
  }

  return { PixiMapController, attach, destroy }
})

vi.mock('pixi.js', () => ({ Assets: pixiMock.Assets, Sprite: pixiMock.Sprite }))
vi.mock('./CalloutOverlayRenderer', () => ({
  CalloutOverlayRenderer: overlayMock.CalloutOverlayRenderer,
}))
vi.mock('./PlayerMarkerRenderer', () => ({
  PlayerMarkerRenderer: markerMock.PlayerMarkerRenderer,
}))
vi.mock('../controllers/PixiMapController', () => ({
  PixiMapController: interactionMock.PixiMapController,
}))

import { MapRenderer } from './MapRenderer'

const map: MapDefinition = {
  id: 'de_mirage',
  name: 'Mirage',
  imagePath: '/maps/de_mirage.png',
  width: 2048,
  height: 2048,
  silhouette: { polygons: [] },
  areas: [],
}

function createApp(width: number, height: number) {
  const stage = { addChild: vi.fn(), removeChild: vi.fn() }
  const screen = { width, height }
  const app = { stage, screen } as unknown as PixiApp

  return { app, stage, screen }
}

describe('MapRenderer', () => {
  const mapController = {
    handlePointerDown: vi.fn(),
    handlePointerMove: vi.fn(),
    handlePointerUp: vi.fn(),
  } as unknown as MapController

  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Sprite.instances = []
    overlayMock.CalloutOverlayRenderer.instances = []
    markerMock.PlayerMarkerRenderer.instances = []
    interactionMock.PixiMapController.instances = []
    pixiMock.assetsLoad.mockResolvedValue({ kind: 'texture' })
    pixiMock.assetsUnload.mockResolvedValue(undefined)
  })

  it('lädt das Radar-Bild und fügt Sprite und Marker hinzu', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()

    const sprite = pixiMock.Sprite.instances[0]!
    const overlay = overlayMock.CalloutOverlayRenderer.instances[0]!
    const marker = markerMock.PlayerMarkerRenderer.instances[0]!
    const interaction = interactionMock.PixiMapController.instances[0]!

    expect(pixiMock.assetsLoad).toHaveBeenCalledWith('/maps/de_mirage.png')
    expect(sprite.texture).toEqual({ kind: 'texture' })
    expect(overlay.areas).toBe(map.areas)
    expect(interaction.controller).toBe(mapController)
    expect(stage.addChild).toHaveBeenCalledWith(sprite, marker.displayObject)
    expect(sprite.position.set).toHaveBeenCalledWith(175, 0)
    expect(sprite.setSize).toHaveBeenCalledWith(450, 450)
    expect(overlayMock.render).not.toHaveBeenCalled()
    expect(interaction.attach).toHaveBeenCalledTimes(1)
    expect(renderer.viewport.displayWidth).toBeCloseTo(450)
    expect(renderer.viewport.displayHeight).toBeCloseTo(450)
  })

  it('mountet das Radar nur einmal', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()
    await renderer.mount()

    expect(pixiMock.assetsLoad).toHaveBeenCalledTimes(1)
    expect(stage.addChild).toHaveBeenCalledTimes(1)
    expect(overlayMock.render).not.toHaveBeenCalled()
  })

  it('berechnet Position und Größe bei Resize neu', async () => {
    const { app, screen } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()

    const sprite = pixiMock.Sprite.instances[0]!

    screen.width = 600
    screen.height = 600
    renderer.resize()

    expect(sprite.position.set).toHaveBeenLastCalledWith(0, 0)
    expect(sprite.setSize).toHaveBeenLastCalledWith(600, 600)
    expect(overlayMock.render).not.toHaveBeenCalled()
    expect(renderer.viewport.offsetX).toBeCloseTo(0)
    expect(renderer.viewport.offsetY).toBeCloseTo(0)
  })

  it('aktualisiert den Marker bei Zustandsänderungen', async () => {
    const { app } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()

    const player = new Player('p', 'de_test', new Position(0.5, 0.5))

    renderer.renderPlayerState({ player, area: null, matchType: 'exact' })

    expect(markerMock.render).toHaveBeenCalledWith(player.position, renderer.viewport)

    renderer.resize()

    expect(markerMock.render).toHaveBeenCalledTimes(2)
  })

  it('entfernt und zerstört Sprite, Overlay und Marker beim Aufräumen', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()

    const sprite = pixiMock.Sprite.instances[0]!
    const overlay = overlayMock.CalloutOverlayRenderer.instances[0]!
    const marker = markerMock.PlayerMarkerRenderer.instances[0]!
    const interaction = interactionMock.PixiMapController.instances[0]!

    renderer.destroy()

    expect(stage.removeChild).toHaveBeenCalledWith(sprite)
    expect(stage.removeChild).toHaveBeenCalledWith(marker.displayObject)
    expect(sprite.destroy).toHaveBeenCalledTimes(1)
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(markerMock.destroy).toHaveBeenCalledTimes(1)
    expect(interaction.destroy).toHaveBeenCalledTimes(1)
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
    const renderer = new MapRenderer(app, map, mapController)
    const mounting = renderer.mount()

    renderer.destroy()
    resolveTexture({ kind: 'texture' })
    await mounting

    expect(stage.addChild).not.toHaveBeenCalled()
    expect(overlayMock.render).not.toHaveBeenCalled()
    expect(pixiMock.Sprite.instances).toHaveLength(0)
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(markerMock.destroy).toHaveBeenCalledTimes(1)
    expect(interactionMock.destroy).toHaveBeenCalledTimes(1)
    expect(pixiMock.assetsUnload).toHaveBeenCalledWith('/maps/de_mirage.png')
  })

  it('lädt nach einem vorherigen Destroy nichts mehr', async () => {
    const { app } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    renderer.destroy()
    await renderer.mount()

    expect(pixiMock.assetsLoad).not.toHaveBeenCalled()
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(markerMock.destroy).toHaveBeenCalledTimes(1)
    expect(interactionMock.destroy).toHaveBeenCalledTimes(1)
  })
})
