import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'

import { MapArea } from '../../domain/entities/MapArea'
import { Player } from '../../domain/entities/Player'
import { Position } from '../../domain/valueObjects/Position'
import type { PlayerCalloutChange } from '../../game/Game'

const gameMock = vi.hoisted(() => {
  const init = vi.fn()
  const resize = vi.fn()
  const destroy = vi.fn()

  class Game {
    static instances: Game[] = []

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
      Game.instances.push(this)
    }
  }

  return { Game, init, resize, destroy }
})

vi.mock('../../game/Game', () => ({ Game: gameMock.Game }))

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
    gameMock.Game.instances = []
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
    expect(gameMock.Game.instances).toHaveLength(1)
    expect(gameMock.init).toHaveBeenCalledTimes(1)
    expect(gameMock.init).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    wrapper.unmount()
  })

  it('leitet Größenänderungen an das Spiel weiter', async () => {
    const wrapper = mountView()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    expect(observer).toBeDefined()
    expect(observer!.observe).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    observer!.trigger(800, 450)

    expect(gameMock.resize).toHaveBeenCalledWith(800, 450)

    wrapper.unmount()
  })

  it('räumt Spiel und Observer beim Unmounten auf', async () => {
    const wrapper = mountView()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    wrapper.unmount()

    expect(gameMock.destroy).toHaveBeenCalledTimes(1)
    expect(observer!.disconnect).toHaveBeenCalledTimes(1)
  })

  it('zeigt einen Hinweis, wenn Pixi nicht initialisiert werden kann', async () => {
    gameMock.init.mockRejectedValueOnce(new Error('WebGL not available'))

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.find('.map-canvas__fallback').exists()).toBe(true)
    expect(wrapper.text()).toContain(i18n.global.t('editor.canvasError'))
    expect(gameMock.destroy).toHaveBeenCalledTimes(1)
    expect(ResizeObserverStub.instances).toHaveLength(0)

    wrapper.unmount()
  })

  it('zeigt den nächstgelegenen Callout an', async () => {
    const wrapper = mountView()

    await flushPromises()

    const options = gameMock.Game.instances[0]!.options
    const player = new Player('player-1', 'de_mirage', new Position(0.5, 0.5))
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

    gameMock.init.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveInit = resolve
      }),
    )

    const wrapper = mountView()

    wrapper.unmount()
    resolveInit()
    await flushPromises()

    expect(gameMock.destroy).toHaveBeenCalledTimes(1)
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

    const options = gameMock.Game.instances[0]!.options
    const player = new Player('player-1', 'de_mirage', new Position(0.5, 0.5))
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

    const options = gameMock.Game.instances[0]!.options
    const player = new Player('player-1', 'de_mirage', new Position(0.5, 0.5))

    options.onPlayerCalloutChange?.({ player, area: null, matchType: 'exact' })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="callout-status"]').text()).toBe(
      i18n.global.t('editor.noCalloutDetected'),
    )

    wrapper.unmount()
  })
})
