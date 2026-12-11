import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'

import { MapArea } from '../../domain/entities/mapArea/MapArea'
import { Player } from '../../domain/entities/player/Player'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import type { PlayerCalloutChange } from '../../editor/Editor'

const editorMock = vi.hoisted(() => {
  const init = vi.fn()
  const resize = vi.fn()
  const destroy = vi.fn()

  class Editor {
    static instances: Editor[] = []

    readonly init = init
    readonly resize = resize
    readonly destroy = destroy

    readonly options: {
      onPlayerCalloutChange?: (change: PlayerCalloutChange) => void
    }

    constructor(
      options: {
        onPlayerCalloutChange?: (change: PlayerCalloutChange) => void
      } = {},
    ) {
      this.options = options
      Editor.instances.push(this)
    }
  }

  return { Editor, init, resize, destroy }
})

vi.mock('../../editor/Editor', () => ({ Editor: editorMock.Editor }))

import EditorView from './EditorView.vue'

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

function mountView() {
  return mount(EditorView, {
    global: { plugins: [i18n, createPinia()] },
  })
}

describe('EditorView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    editorMock.Editor.instances = []
    ResizeObserverStub.instances = []
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('initialisiert das Spiel mit dem Karten-Element', async () => {
    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.find('h1').exists()).toBe(false)
    expect(wrapper.find('.editor-view__header').exists()).toBe(false)
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      i18n.global.t('editor.mapAreaLabel'),
    )
    expect(editorMock.Editor.instances).toHaveLength(1)
    expect(editorMock.init).toHaveBeenCalledTimes(1)
    expect(editorMock.init).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    wrapper.unmount()
  })

  it('leitet Größenänderungen an das Spiel weiter', async () => {
    const wrapper = mountView()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    expect(observer).toBeDefined()
    expect(observer!.observe).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    observer!.trigger(800, 450)

    expect(editorMock.resize).toHaveBeenCalledWith(800, 450)

    wrapper.unmount()
  })

  it('räumt Spiel und Observer beim Unmounten auf', async () => {
    const wrapper = mountView()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    wrapper.unmount()

    expect(editorMock.destroy).toHaveBeenCalledTimes(1)
    expect(observer!.disconnect).toHaveBeenCalledTimes(1)
  })

  it('zeigt einen Hinweis, wenn Pixi nicht initialisiert werden kann', async () => {
    editorMock.init.mockRejectedValueOnce(new Error('WebGL not available'))

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.find('.map-canvas__fallback').exists()).toBe(true)
    expect(wrapper.text()).toContain(i18n.global.t('editor.canvasError'))
    expect(editorMock.destroy).toHaveBeenCalledTimes(1)
    expect(ResizeObserverStub.instances).toHaveLength(0)

    wrapper.unmount()
  })

  it('zeigt den nächstgelegenen Callout an', async () => {
    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options
    const player = new Player('player-1', 'de_mirage', new PlayerPosition('player-1', 0.5, 0.5))
    const area = new MapArea('middle', 'Middle', [])

    options.onPlayerCalloutChange?.({ player, area, matchType: 'nearest' })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="callout-status"]').text()).toBe(
      i18n.global.t('editor.nearestCalloutDetected', { name: 'Middle' }),
    )

    wrapper.unmount()
  })

  it('räumt ein Spiel auf, das erst nach dem Unmounten fertig wird', async () => {
    let resolveInit: () => void = () => {}

    editorMock.init.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveInit = resolve
      }),
    )

    const wrapper = mountView()

    wrapper.unmount()
    resolveInit()
    await flushPromises()

    expect(editorMock.destroy).toHaveBeenCalledTimes(1)
    expect(ResizeObserverStub.instances).toHaveLength(0)
  })

  it('zeigt zunächst keinen platzierten Spieler an', async () => {
    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.get('[data-testid="callout-status"]').text()).toBe(
      i18n.global.t('editor.noPlayerPlaced'),
    )

    wrapper.unmount()
  })

  it('zeigt den erkannten Callout-Namen an', async () => {
    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options
    const player = new Player('player-1', 'de_mirage', new PlayerPosition('player-1', 0.5, 0.5))
    const area = new MapArea('middle', 'Middle', [])

    options.onPlayerCalloutChange?.({ player, area, matchType: 'exact' })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="callout-status"]').text()).toBe(
      i18n.global.t('editor.calloutDetected', { name: 'Middle' }),
    )

    wrapper.unmount()
  })

  it('zeigt an, wenn kein Callout erkannt wurde', async () => {
    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options
    const player = new Player('player-1', 'de_mirage', new PlayerPosition('player-1', 0.5, 0.5))

    options.onPlayerCalloutChange?.({ player, area: null, matchType: 'exact' })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="callout-status"]').text()).toBe(
      i18n.global.t('editor.noCalloutDetected'),
    )

    wrapper.unmount()
  })
})
