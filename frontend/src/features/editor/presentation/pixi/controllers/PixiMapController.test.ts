import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FederatedPointerEvent } from 'pixi.js'

import type { MapController } from '../../../interface-adapters/controllers/MapController'
import type { PixiApp } from '../PixiApp'
import { PixiMapController } from './PixiMapController'

function pointerEvent(x: number, y: number, button = 0): FederatedPointerEvent {
  return {
    global: { x, y },
    button,
    stopPropagation: vi.fn(),
  } as unknown as FederatedPointerEvent
}

function createApp(width: number, height: number) {
  const handlers = new Map<string, (event: FederatedPointerEvent) => void>()
  const stage = {
    eventMode: 'passive',
    hitArea: null as unknown,
    on: vi.fn((event: string, handler: (event: FederatedPointerEvent) => void) => {
      handlers.set(event, handler)
      return stage
    }),
    off: vi.fn((event: string, handler: (event: FederatedPointerEvent) => void) => {
      if (handlers.get(event) === handler) {
        handlers.delete(event)
      }
      return stage
    }),
  }
  const screen = { width, height }
  const app = { stage, screen } as unknown as PixiApp

  return { app, stage, screen, handlers }
}

describe('PixiMapController', () => {
  let mapController: {
    handlePointerDown: ReturnType<typeof vi.fn>
    handlePointerMove: ReturnType<typeof vi.fn>
    handlePointerUp: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mapController = {
      handlePointerDown: vi.fn(),
      handlePointerMove: vi.fn(),
      handlePointerUp: vi.fn(),
    }
  })

  function controller(app: PixiApp): PixiMapController {
    return new PixiMapController(app, mapController as unknown as MapController)
  }

  it('registriert die Pointer-Events', () => {
    const { app, stage, screen, handlers } = createApp(800, 450)

    controller(app).attach()

    expect(stage.eventMode).toBe('static')
    expect(stage.hitArea).toBe(screen)
    expect(handlers.has('pointerdown')).toBe(true)
    expect(handlers.has('pointermove')).toBe(true)
    expect(handlers.has('pointerup')).toBe(true)
    expect(handlers.has('pointerupoutside')).toBe(true)
  })

  it('leitet Klickkoordinaten an den MapController weiter', () => {
    const { app, handlers } = createApp(800, 450)
    const pixiController = controller(app)

    pixiController.attach()
    handlers.get('pointerdown')!(pointerEvent(400, 225))

    expect(mapController.handlePointerDown).toHaveBeenCalledWith({ x: 400, y: 225 }, 0)
  })

  it('leitet Drag-Koordinaten und Pointerup weiter', () => {
    const { app, handlers } = createApp(800, 450)
    const pixiController = controller(app)

    pixiController.attach()
    handlers.get('pointermove')!(pointerEvent(450, 250))
    handlers.get('pointerup')!(pointerEvent(450, 250))

    expect(mapController.handlePointerMove).toHaveBeenCalledWith({ x: 450, y: 250 })
    expect(mapController.handlePointerUp).toHaveBeenCalledTimes(1)
  })

  it('ignoriert andere Maustasten', () => {
    const { app, handlers } = createApp(800, 450)
    const pixiController = controller(app)

    pixiController.attach()
    handlers.get('pointerdown')!(pointerEvent(400, 225, 2))

    expect(mapController.handlePointerDown).not.toHaveBeenCalled()
  })

  it('entfernt die Events beim Destroy und beendet den Drag', () => {
    const { app, handlers } = createApp(800, 450)
    const pixiController = controller(app)

    pixiController.attach()
    pixiController.attach()
    pixiController.destroy()

    expect(handlers.size).toBe(0)
    expect(mapController.handlePointerUp).toHaveBeenCalledTimes(1)
  })
})
