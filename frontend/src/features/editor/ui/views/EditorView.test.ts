import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'
import type { Strategy as StrategyDto } from '@/shared/api/types'

import type { PlayerMoveContext } from '../../application/models/PlayerMoveContext'
import { Position } from '../../domain/valueObjects/Position'
import type { PlayerPositionChange } from '../../canvas/Editor'

const routeMock = vi.hoisted(() => ({
  query: {} as Record<string, string>,
}))

const strategyStoreMock = vi.hoisted(() => ({
  currentStrategyErrorKey: null as string | null,
  currentStrategyLoading: false,
  loadStrategyDto: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeMock,
}))

vi.mock('@/features/strategies/store/strategyStore', () => ({
  useStrategyStore: () => strategyStoreMock,
}))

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
      playerMoveContext?: PlayerMoveContext
      mapId?: string
      initialPosition?: Position | null
      onPlayerPositionChange?: (change: PlayerPositionChange) => void
    }

    constructor(
      options: {
        playerMoveContext?: PlayerMoveContext
        mapId?: string
        initialPosition?: Position | null
        onPlayerPositionChange?: (change: PlayerPositionChange) => void
      } = {},
    ) {
      this.options = options
      Editor.instances.push(this)
    }
  }

  return { Editor, init, resize, destroy }
})

vi.mock('../../canvas/Editor', () => ({ Editor: editorMock.Editor }))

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

function strategyDto(overrides: Partial<StrategyDto> = {}): StrategyDto {
  return {
    id: 'strategy-1',
    name: 'Dust2 Execute',
    mapId: 'de_dust2',
    team: {
      id: 'team-1',
      side: 'T',
      players: [
        { id: 'player-1', name: 'Entry' },
        { id: 'player-2', name: 'Support' },
      ],
    },
    bots: [],
    steps: [
      {
        id: 'step-2',
        name: 'Execute',
        order: 2,
        playerPositions: [{ playerId: 'player-2', position: { x: 0.8, y: 0.2 } }],
        botPositions: [],
      },
      {
        id: 'step-1',
        name: 'Setup',
        order: 1,
        playerPositions: [{ playerId: 'player-1', position: { x: 0.25, y: 0.75 } }],
        botPositions: [],
      },
    ],
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    version: 1,
    ...overrides,
  }
}

describe('EditorView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    routeMock.query = {}
    strategyStoreMock.loadStrategyDto.mockReset()
    strategyStoreMock.loadStrategyDto.mockResolvedValue(null)
    strategyStoreMock.currentStrategyErrorKey = null
    strategyStoreMock.currentStrategyLoading = false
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

    expect(wrapper.find('.editor-view__header').exists()).toBe(false)
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      i18n.global.t('editor.mapAreaLabel'),
    )
    expect(editorMock.Editor.instances).toHaveLength(1)
    expect(editorMock.Editor.instances[0]!.options.playerMoveContext).toBeUndefined()
    expect(wrapper.get('.editor-view__map-name').text()).toBe(i18n.global.t('maps.de_mirage'))
    expect(editorMock.init).toHaveBeenCalledTimes(1)
    expect(editorMock.init).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    wrapper.unmount()
  })

  it('lädt die Strategie und verwendet Map, ersten Schritt und ersten Spieler', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyStoreMock.loadStrategyDto.mockResolvedValue(strategyDto())

    const wrapper = mountView()

    await flushPromises()

    expect(strategyStoreMock.loadStrategyDto).toHaveBeenCalledWith('strategy-1')

    const options = editorMock.Editor.instances[0]!.options

    expect(options.playerMoveContext).toEqual({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
    })
    expect(options.mapId).toBe('de_dust2')
    expect(options.initialPosition).toBeInstanceOf(Position)
    expect(options.initialPosition?.x).toBeCloseTo(0.25)
    expect(options.initialPosition?.y).toBeCloseTo(0.75)
    expect(wrapper.get('.editor-view__map-name').text()).toBe(i18n.global.t('maps.de_dust2'))

    wrapper.unmount()
  })

  it('zeigt einen Fehler bei unbekannter Map und startet den Editor nicht', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyStoreMock.loadStrategyDto.mockResolvedValue(strategyDto({ mapId: 'de_unknown' }))

    const wrapper = mountView()

    await flushPromises()

    expect(editorMock.Editor.instances).toHaveLength(0)
    expect(wrapper.find('.editor-view__map-name').exists()).toBe(false)
    expect(wrapper.text()).toContain(
      i18n.global.t('editor.unsupportedMap', { mapId: 'de_unknown' }),
    )

    wrapper.unmount()
  })

  it('zeigt einen Fehler beim Laden der Strategie und startet den Editor nicht', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyStoreMock.currentStrategyErrorKey = 'strategies.errors.notFound'

    const wrapper = mountView()

    await flushPromises()

    expect(editorMock.Editor.instances).toHaveLength(0)
    expect(wrapper.find('.editor-view__map-name').exists()).toBe(false)
    expect(wrapper.text()).toContain(i18n.global.t('strategies.errors.notFound'))

    wrapper.unmount()
  })

  it('startet ohne Realtime-Kontext, wenn Schritt oder Spieler fehlen', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyStoreMock.loadStrategyDto.mockResolvedValue(
      strategyDto({
        mapId: 'de_inferno',
        steps: [],
        team: { id: 'team-1', side: 'T', players: [] },
      }),
    )

    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options

    expect(options.mapId).toBe('de_inferno')
    expect(options.playerMoveContext).toBeUndefined()
    expect(wrapper.get('.editor-view__map-name').text()).toBe(i18n.global.t('maps.de_inferno'))
    expect(wrapper.text()).toContain(i18n.global.t('editor.noStrategyPlayer'))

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

    options.onPlayerPositionChange?.({
      playerId: 'player-1',
      position: new Position(0.5, 0.5),
      callout: 'Middle',
      calloutMatchType: 'exact',
    })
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

    options.onPlayerPositionChange?.({
      playerId: 'player-1',
      position: new Position(0.5, 0.5),
      callout: null,
      calloutMatchType: null,
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="callout-status"]').text()).toBe(
      i18n.global.t('editor.noCalloutDetected'),
    )

    wrapper.unmount()
  })
})
