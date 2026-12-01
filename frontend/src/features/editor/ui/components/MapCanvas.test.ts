import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import i18n from '@/app/i18n'
import * as mapRenderer from '../../rendering/mapRenderer'
import type { MapRenderer } from '../../rendering/mapRenderer'
import MapCanvas from './MapCanvas.vue'

vi.mock('../../rendering/mapRenderer', () => ({
  createMapRenderer: vi.fn(),
}))

const mockedCreateMapRenderer = vi.mocked(mapRenderer.createMapRenderer)

class ResizeObserverStub {
  static instances: ResizeObserverStub[] = []

  readonly observe = vi.fn()
  readonly unobserve = vi.fn()
  readonly disconnect = vi.fn()
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    ResizeObserverStub.instances.push(this)
  }

  trigger(width: number, height: number): void {
    this.callback(
      [{ contentRect: { width, height } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
}

function mountCanvas() {
  return mount(MapCanvas, {
    global: { plugins: [i18n] },
  })
}

describe('MapCanvas', () => {
  const renderer: MapRenderer = {
    resize: vi.fn(),
    destroy: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    ResizeObserverStub.instances = []
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
    mockedCreateMapRenderer.mockResolvedValue(renderer)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('initialisiert den Renderer auf der Kartenfläche', async () => {
    const wrapper = mountCanvas()

    await flushPromises()

    expect(mockedCreateMapRenderer).toHaveBeenCalledTimes(1)
    expect(mockedCreateMapRenderer).toHaveBeenCalledWith({
      host: wrapper.get('.map-canvas__surface').element,
      placeholderText: i18n.global.t('editor.mapPlaceholder'),
    })
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      i18n.global.t('editor.mapAreaLabel'),
    )

    wrapper.unmount()
  })

  it('leitet Größenänderungen an den Renderer weiter', async () => {
    const wrapper = mountCanvas()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    expect(observer).toBeDefined()
    expect(observer!.observe).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    observer!.trigger(800, 450)

    expect(renderer.resize).toHaveBeenCalledWith(800, 450)

    wrapper.unmount()
  })

  it('räumt Renderer und Observer beim Unmounten auf', async () => {
    const wrapper = mountCanvas()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    wrapper.unmount()

    expect(renderer.destroy).toHaveBeenCalledTimes(1)
    expect(observer!.disconnect).toHaveBeenCalledTimes(1)
  })

  it('zeigt einen Hinweis, wenn WebGL nicht verfügbar ist', async () => {
    mockedCreateMapRenderer.mockRejectedValueOnce(new Error('WebGL not available'))

    const wrapper = mountCanvas()

    await flushPromises()

    expect(wrapper.find('.map-canvas__fallback').exists()).toBe(true)
    expect(wrapper.text()).toContain(i18n.global.t('editor.canvasError'))

    wrapper.unmount()
  })

  it('räumt einen Renderer auf, der erst nach dem Unmounten fertig wird', async () => {
    let resolveRenderer: (value: MapRenderer) => void = () => {}

    mockedCreateMapRenderer.mockReturnValueOnce(
      new Promise<MapRenderer>((resolve) => {
        resolveRenderer = resolve
      }),
    )

    const wrapper = mountCanvas()

    wrapper.unmount()
    resolveRenderer(renderer)
    await flushPromises()

    expect(renderer.destroy).toHaveBeenCalledTimes(1)
    expect(ResizeObserverStub.instances).toHaveLength(0)
  })
})
