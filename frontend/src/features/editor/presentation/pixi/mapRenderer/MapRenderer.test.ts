import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { MapDefinition } from '../../../domain/models/MapDefinition'
import { Player } from '../../../domain/entities/Player'
import { Position } from '../../../domain/value-objects/Position'
import type { MapController } from '../../../interface-adapters/controllers/MapController'
import type { PixiApp } from '../PixiApp'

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

const radarMock = vi.hoisted(() => {
  const mount = vi.fn()
  const layout = vi.fn()
  const destroy = vi.fn()

  class RadarSpriteRenderer {
    static instances: RadarSpriteRenderer[] = []

    readonly imagePath: string
    readonly mount = mount
    readonly layout = layout
    readonly destroy = destroy

    constructor(imagePath: string) {
      this.imagePath = imagePath
      RadarSpriteRenderer.instances.push(this)
    }
  }

  return { RadarSpriteRenderer, mount, layout, destroy }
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

vi.mock('./CalloutOverlayRenderer', () => ({
  CalloutOverlayRenderer: overlayMock.CalloutOverlayRenderer,
}))
vi.mock('./PlayerMarkerRenderer', () => ({
  PlayerMarkerRenderer: markerMock.PlayerMarkerRenderer,
}))
vi.mock('./RadarSpriteRenderer', () => ({
  RadarSpriteRenderer: radarMock.RadarSpriteRenderer,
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
    overlayMock.CalloutOverlayRenderer.instances = []
    markerMock.PlayerMarkerRenderer.instances = []
    radarMock.RadarSpriteRenderer.instances = []
    interactionMock.PixiMapController.instances = []
    radarMock.mount.mockResolvedValue(undefined)
  })

  it('erstellt den Radar-Renderer und mountet Marker und Interaktion', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()

    const overlay = overlayMock.CalloutOverlayRenderer.instances[0]!
    const marker = markerMock.PlayerMarkerRenderer.instances[0]!
    const radar = radarMock.RadarSpriteRenderer.instances[0]!
    const interaction = interactionMock.PixiMapController.instances[0]!

    expect(radar.imagePath).toBe('/maps/de_mirage.png')
    expect(overlay.areas).toBe(map.areas)
    expect(interaction.controller).toBe(mapController)
    expect(radarMock.mount).toHaveBeenCalledWith(stage)
    expect(stage.addChild).toHaveBeenCalledWith(marker.displayObject)
    expect(radarMock.layout).toHaveBeenCalledWith(renderer.viewport)
    expect(interaction.attach).toHaveBeenCalledTimes(1)
    expect(overlayMock.render).not.toHaveBeenCalled()
    expect(renderer.viewport.displayWidth).toBeCloseTo(450)
    expect(renderer.viewport.displayHeight).toBeCloseTo(450)
  })

  it('mountet das Radar nur einmal', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()
    await renderer.mount()

    expect(radarMock.mount).toHaveBeenCalledTimes(1)
    expect(stage.addChild).toHaveBeenCalledTimes(1)
    expect(overlayMock.render).not.toHaveBeenCalled()
  })

  it('berechnet Position und Größe bei Resize neu', async () => {
    const { app, screen } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()

    screen.width = 600
    screen.height = 600
    renderer.resize()

    expect(radarMock.layout).toHaveBeenLastCalledWith(renderer.viewport)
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

  it('entfernt und zerstört Marker, Radar, Overlay und Interaktion beim Aufräumen', async () => {
    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    await renderer.mount()

    const marker = markerMock.PlayerMarkerRenderer.instances[0]!
    const interaction = interactionMock.PixiMapController.instances[0]!

    renderer.destroy()

    expect(stage.removeChild).toHaveBeenCalledWith(marker.displayObject)
    expect(radarMock.destroy).toHaveBeenCalledTimes(1)
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(markerMock.destroy).toHaveBeenCalledTimes(1)
    expect(interaction.destroy).toHaveBeenCalledTimes(1)
  })

  it('fügt nach einem Destroy während des Ladens keinen Marker hinzu', async () => {
    let resolveMount: () => void = () => {}

    radarMock.mount.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveMount = resolve
      }),
    )

    const { app, stage } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)
    const mounting = renderer.mount()

    renderer.destroy()
    resolveMount()
    await mounting

    expect(stage.addChild).not.toHaveBeenCalled()
    expect(interactionMock.attach).not.toHaveBeenCalled()
    expect(overlayMock.render).not.toHaveBeenCalled()
    expect(radarMock.destroy).toHaveBeenCalledTimes(1)
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(markerMock.destroy).toHaveBeenCalledTimes(1)
    expect(interactionMock.destroy).toHaveBeenCalledTimes(1)
  })

  it('lädt nach einem vorherigen Destroy nichts mehr', async () => {
    const { app } = createApp(800, 450)
    const renderer = new MapRenderer(app, map, mapController)

    renderer.destroy()
    await renderer.mount()

    expect(radarMock.mount).not.toHaveBeenCalled()
    expect(overlayMock.destroy).toHaveBeenCalledTimes(1)
    expect(markerMock.destroy).toHaveBeenCalledTimes(1)
    expect(radarMock.destroy).toHaveBeenCalledTimes(1)
    expect(interactionMock.destroy).toHaveBeenCalledTimes(1)
  })
})
