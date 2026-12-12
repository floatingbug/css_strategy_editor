import { beforeEach, describe, expect, it, vi } from 'vitest'

const pixiMock = vi.hoisted(() => {
  const autoDetectRenderer = vi.fn()
  const tickerAdd = vi.fn()
  const tickerStart = vi.fn()
  const tickerStop = vi.fn()
  const tickerDestroy = vi.fn()

  class Ticker {
    static instances: Ticker[] = []

    readonly add = tickerAdd
    readonly start = tickerStart
    readonly stop = tickerStop
    readonly destroy = tickerDestroy

    constructor() {
      Ticker.instances.push(this)
    }
  }

  return {
    autoDetectRenderer,
    Ticker,
    tickerAdd,
    tickerStart,
    tickerStop,
    tickerDestroy,
  }
})

const mapMock = vi.hoisted(() => {
  const resize = vi.fn()
  const destroy = vi.fn()

  class MirageContainer {
    static instances: MirageContainer[] = []

    readonly ready = Promise.resolve()
    readonly resize = resize
    readonly destroy = destroy
    readonly screen: unknown
    readonly playerContainer: unknown

    constructor(screen: unknown, playerContainer: unknown) {
      this.screen = screen
      this.playerContainer = playerContainer
      MirageContainer.instances.push(this)
    }
  }

  return { MirageContainer, resize, destroy }
})

const playerContainerMock = vi.hoisted(() => {
  class PlayerContainer {
    static instances: PlayerContainer[] = []

    readonly playerController: unknown

    constructor(playerController: unknown) {
      this.playerController = playerController
      PlayerContainer.instances.push(this)
    }
  }

  return { PlayerContainer }
})

const controllerMock = vi.hoisted(() => {
  class PlayerController {
    static instances: PlayerController[] = []

    readonly options: unknown

    constructor(options: unknown) {
      this.options = options
      PlayerController.instances.push(this)
    }
  }

  return { PlayerController }
})

vi.mock('pixi.js', () => ({
  autoDetectRenderer: pixiMock.autoDetectRenderer,
  Ticker: pixiMock.Ticker,
}))
vi.mock('./pixi/containers/MirageContainer', () => ({ MirageContainer: mapMock.MirageContainer }))
vi.mock('./pixi/containers/PlayerContainer', () => ({
  PlayerContainer: playerContainerMock.PlayerContainer,
}))
vi.mock('../interface-adapters/controllers/PlayerController', () => ({
  PlayerController: controllerMock.PlayerController,
}))

import { Editor } from './Editor'

function createHost(width = 800, height = 450): HTMLDivElement {
  const host = document.createElement('div')

  Object.defineProperty(host, 'clientWidth', { configurable: true, value: width })
  Object.defineProperty(host, 'clientHeight', { configurable: true, value: height })

  return host
}

function mockRenderer(width = 800, height = 450) {
  const screen = { width, height }
  const canvas = document.createElement('canvas')
  const renderer = {
    screen,
    canvas,
    resize: vi.fn((nextWidth: number, nextHeight: number) => {
      screen.width = nextWidth
      screen.height = nextHeight
    }),
    render: vi.fn(),
    destroy: vi.fn(),
  }

  pixiMock.autoDetectRenderer.mockResolvedValue(renderer)

  return { renderer, screen, canvas }
}

describe('Editor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pixiMock.Ticker.instances = []
    mapMock.MirageContainer.instances = []
    playerContainerMock.PlayerContainer.instances = []
    controllerMock.PlayerController.instances = []
  })

  it('erstellt Renderer, Map-Container, Player-Container und Controller', async () => {
    const host = createHost()
    const { renderer, canvas } = mockRenderer()
    const onPlayerPositionChange = vi.fn()
    const editor = new Editor({ onPlayerPositionChange })

    await editor.init(host)

    const mapContainer = mapMock.MirageContainer.instances[0]
    const playerContainer = playerContainerMock.PlayerContainer.instances[0]
    const controller = controllerMock.PlayerController.instances[0]

    expect(pixiMock.autoDetectRenderer).toHaveBeenCalledWith(
      expect.objectContaining({
        width: 800,
        height: 450,
        background: 0x0b1220,
        antialias: true,
        autoDensity: true,
      }),
    )
    expect(host.contains(canvas)).toBe(true)
    expect(canvas.style.display).toBe('block')
    expect(mapContainer?.screen).toBe(renderer.screen)
    expect(mapContainer?.playerContainer).toBe(playerContainer)
    expect(playerContainer?.playerController).toBe(controller)
    expect(controller?.options).toEqual(
      expect.objectContaining({
        onPlayerPositionChange,
        updatePlayerPositionUseCase: expect.anything(),
      }),
    )
    expect(mapMock.resize).toHaveBeenCalledTimes(1)
    expect(pixiMock.tickerStart).toHaveBeenCalledTimes(1)
  })

  it('rendert den Map-Container bei jedem Ticker-Tick', async () => {
    const { renderer } = mockRenderer()
    const editor = new Editor()

    await editor.init(createHost())

    const tick = pixiMock.tickerAdd.mock.calls[0]?.[0] as (() => void) | undefined

    expect(tick).toBeDefined()
    tick!()

    expect(renderer.render).toHaveBeenCalledWith(mapMock.MirageContainer.instances[0])
  })

  it('initialisiert nur einmal', async () => {
    mockRenderer()
    const editor = new Editor()

    await editor.init(createHost())
    await editor.init(createHost())

    expect(pixiMock.autoDetectRenderer).toHaveBeenCalledTimes(1)
    expect(mapMock.MirageContainer.instances).toHaveLength(1)
    expect(playerContainerMock.PlayerContainer.instances).toHaveLength(1)
    expect(controllerMock.PlayerController.instances).toHaveLength(1)
  })

  it('delegiert Resize an Renderer und Map-Container', async () => {
    const { renderer } = mockRenderer()
    const editor = new Editor()

    editor.resize(800, 450)

    expect(renderer.resize).not.toHaveBeenCalled()

    await editor.init(createHost())
    editor.resize(600, 500)

    expect(renderer.resize).toHaveBeenCalledWith(600, 500)
    expect(mapMock.resize).toHaveBeenCalledTimes(2)
  })

  it('begrenzt Resize auf die minimale Größe', async () => {
    const { renderer } = mockRenderer()
    const editor = new Editor()

    await editor.init(createHost())
    editor.resize(0, 0)

    expect(renderer.resize).toHaveBeenCalledWith(1, 1)
  })

  it('zerstört Ticker, Map-Container und Renderer in dieser Reihenfolge', async () => {
    const { renderer } = mockRenderer()
    const editor = new Editor()

    await editor.init(createHost())
    editor.destroy()

    expect(pixiMock.tickerStop).toHaveBeenCalledTimes(1)
    expect(pixiMock.tickerDestroy).toHaveBeenCalledTimes(1)
    expect(mapMock.destroy).toHaveBeenCalledTimes(1)
    expect(renderer.destroy).toHaveBeenCalledWith({ removeView: true })

    const order = [
      pixiMock.tickerStop,
      pixiMock.tickerDestroy,
      mapMock.destroy,
      renderer.destroy,
    ].map((fn) => fn.mock.invocationCallOrder[0]!)

    expect(order).toEqual([...order].sort((first, second) => first - second))
  })
})
