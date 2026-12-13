import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'

import { PlayerState } from '../../domain/entities/strategy/PlayerState'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Step } from '../../domain/entities/strategy/Step'
import { Team } from '../../domain/entities/strategy/Team'
import { TeamPlayer } from '../../domain/entities/strategy/TeamPlayer'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { Position } from '../../domain/valueObjects/Position'
import type { PlayerPositionChange } from '../../canvas/Editor'

const routeMock = vi.hoisted(() => ({
  query: {} as Record<string, string>,
}))

const strategyControllerMock = vi.hoisted(() => {
  const loadStrategy = vi.fn()
  const updateStep = vi.fn()
  const updatePlayer = vi.fn()

  class StrategyController {
    readonly loadStrategy = loadStrategy
    readonly updateStep = updateStep
    readonly updatePlayer = updatePlayer
  }

  return { StrategyController, loadStrategy, updateStep, updatePlayer }
})

vi.mock('vue-router', () => ({
  useRoute: () => routeMock,
}))

vi.mock('../../interface-adapters/controllers/StrategyController', () => ({
  StrategyController: strategyControllerMock.StrategyController,
}))

const editorMock = vi.hoisted(() => {
  const init = vi.fn()
  const resize = vi.fn()
  const destroy = vi.fn()
  const setPlayerColor = vi.fn()

  class Editor {
    static instances: Editor[] = []

    readonly init = init
    readonly resize = resize
    readonly destroy = destroy
    readonly setPlayerColor = setPlayerColor

    readonly options: {
      strategy?: Strategy
      onPlayerPositionChange?: (change: PlayerPositionChange) => void
      onPlayerSelect?: (playerId: string) => void
    }

    constructor(
      options: {
        strategy?: Strategy
        onPlayerPositionChange?: (change: PlayerPositionChange) => void
        onPlayerSelect?: (playerId: string) => void
      } = {},
    ) {
      this.options = options
      Editor.instances.push(this)
    }
  }

  return { Editor, init, resize, destroy, setPlayerColor }
})

vi.mock('../../canvas/Editor', () => ({
  Editor: editorMock.Editor,
  OFFLINE_PLAYER_ID: 'player-1',
}))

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
    global: { plugins: [i18n, createPinia()], stubs: { teleport: true } },
  })
}

function strategyEntity({
  mapId = 'de_dust2',
  players = [new TeamPlayer('player-1', 'Entry'), new TeamPlayer('player-2', 'Support')],
  steps = [
    new Step('step-2', 'Execute', 2, [new PlayerPosition('player-2', new Position(0.8, 0.2))]),
    new Step(
      'step-1',
      'Setup',
      1,
      [new PlayerPosition('player-1', new Position(0.25, 0.75))],
      [],
      [],
      [new PlayerState('player-1', 100, 0, 3200, false, false, [], [], null)],
    ),
  ],
}: {
  mapId?: string
  players?: TeamPlayer[]
  steps?: Step[]
} = {}): Strategy {
  return new Strategy(
    'strategy-1',
    'Dust2 Execute',
    mapId,
    new Team('team-1', 'T', players),
    [],
    steps,
    '2026-12-12T10:00:00.000Z',
    '2026-12-12T10:00:00.000Z',
    1,
  )
}

describe('EditorView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    routeMock.query = {}
    strategyControllerMock.loadStrategy.mockReset()
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: null,
      errorKey: 'editor.strategyLoadFailed',
    })
    strategyControllerMock.updateStep.mockReset()
    strategyControllerMock.updatePlayer.mockReset()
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
    expect(editorMock.Editor.instances[0]!.options.strategy).toBeUndefined()
    expect(wrapper.get('.editor-view__map-name').text()).toBe(i18n.global.t('maps.de_mirage'))
    expect(editorMock.init).toHaveBeenCalledTimes(1)
    expect(editorMock.init).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    wrapper.unmount()
  })

  it('lädt die Strategie und übergibt sie an den Editor', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()

    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy,
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    expect(strategyControllerMock.loadStrategy).toHaveBeenCalledWith('strategy-1')

    const options = editorMock.Editor.instances[0]!.options

    expect(options.strategy).toBe(strategy)
    expect(wrapper.get('.editor-view__map-name').text()).toBe(i18n.global.t('maps.de_dust2'))
    expect(wrapper.get('[data-testid="callout-status-player-1"]').text()).toContain('Entry')
    expect(wrapper.get('[data-testid="callout-status-player-2"]').text()).toContain('Support')

    wrapper.unmount()
  })

  it('zeigt die Eigenschaften des aktuellen Schritts rechts neben der Karte', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    const workspace = wrapper.get('.editor-view__workspace')

    expect(workspace.find('.map-canvas').exists()).toBe(true)
    expect(workspace.find('.step-panel').exists()).toBe(true)
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup')
    expect(wrapper.find('#step-order').exists()).toBe(false)
    expect(wrapper.get('[data-testid="callout-status-player-1"]').text()).toContain('Entry')
    expect(wrapper.get('[data-testid="callout-status-player-2"]').text()).toContain('Support')
    expect(wrapper.find('.step-panel').text()).toContain(i18n.global.t('editor.noBotPositions'))

    wrapper.unmount()
  })

  it('wählt einen Spieler über das Panel aus und wieder ab', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')

    expect(wrapper.get('[data-testid="callout-status-player-1"]').attributes('aria-expanded')).toBe(
      'true',
    )

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')

    expect(wrapper.get('[data-testid="callout-status-player-1"]').attributes('aria-expanded')).toBe(
      'false',
    )

    wrapper.unmount()
  })

  it('wählt einen Spieler über die Karte aus', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options

    expect(typeof options.onPlayerSelect).toBe('function')

    options.onPlayerSelect?.('player-2')
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="callout-status-player-2"]').attributes('aria-expanded')).toBe(
      'true',
    )
    expect(wrapper.get('[data-testid="callout-status-player-1"]').attributes('aria-expanded')).toBe(
      'false',
    )

    wrapper.unmount()
  })

  it('speichert die Farbe des ausgewählten Spielers', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })
    strategyControllerMock.updatePlayer.mockResolvedValue({
      strategy: strategyEntity({
        players: [
          new TeamPlayer('player-1', 'Entry', '#38bdf8'),
          new TeamPlayer('player-2', 'Support'),
        ],
      }),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get(`[aria-label="${i18n.global.t('editor.playerColors.sky')}"]`).trigger('click')
    await flushPromises()

    expect(strategyControllerMock.updatePlayer).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      playerId: 'player-1',
      color: '#38bdf8',
    })
    expect(editorMock.setPlayerColor).toHaveBeenCalledWith('player-1', '#38bdf8')
    expect(
      wrapper
        .get(`[aria-label="${i18n.global.t('editor.playerColors.sky')}"]`)
        .attributes('aria-pressed'),
    ).toBe('true')

    wrapper.unmount()
  })

  it('zeigt den Spielerzustand des ausgewählten Spielers', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')

    expect(wrapper.get('[data-testid="player-state-health"]').text()).toBe('100')
    expect(wrapper.get('[data-testid="player-state-money"]').text()).toBe('$3200')

    wrapper.unmount()
  })

  it('öffnet das Kaufmenü für den ausgewählten Spieler', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')

    expect(wrapper.get('[role="dialog"]').text()).toContain(i18n.global.t('editor.buyMenu.title'))
    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('editor.buyMenu.subtitle', { name: 'Entry' }),
    )

    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('speichert geänderte Step-Eigenschaften', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })
    strategyControllerMock.updateStep.mockResolvedValue({
      strategy: strategyEntity({
        steps: [
          new Step('step-2', 'Execute', 2, [
            new PlayerPosition('player-2', new Position(0.8, 0.2)),
          ]),
          new Step('step-1', 'Setup neu', 1, [
            new PlayerPosition('player-1', new Position(0.25, 0.75)),
          ]),
        ],
      }),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('#step-name').setValue('Setup neu')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(strategyControllerMock.updateStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      name: 'Setup neu',
      order: 1,
    })
    expect(wrapper.get('.step-panel').text()).toContain(i18n.global.t('editor.stepSaved'))
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup neu')
    expect(wrapper.get('.step-panel__row-name').text()).toBe('Entry')

    wrapper.unmount()
  })

  it('zeigt einen Fehler, wenn das Speichern des Schritts fehlschlägt', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })
    strategyControllerMock.updateStep.mockResolvedValue({
      strategy: null,
      errorKey: 'strategies.errors.conflict',
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('#step-name').setValue('Execute')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('.step-panel__message--error').text()).toBe(
      i18n.global.t('strategies.errors.conflict'),
    )

    wrapper.unmount()
  })

  it('zeigt einen Fehler bei unbekannter Map und startet den Editor nicht', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity({ mapId: 'de_unknown' }),
      errorKey: null,
    })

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
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: null,
      errorKey: 'strategies.errors.notFound',
    })

    const wrapper = mountView()

    await flushPromises()

    expect(editorMock.Editor.instances).toHaveLength(0)
    expect(wrapper.find('.editor-view__map-name').exists()).toBe(false)
    expect(wrapper.text()).toContain(i18n.global.t('strategies.errors.notFound'))

    wrapper.unmount()
  })

  it('zeigt einen Hinweis, wenn Schritt oder Spieler fehlen', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity({
      mapId: 'de_inferno',
      steps: [],
      players: [],
    })

    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy,
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options

    expect(options.strategy).toBe(strategy)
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

  it('zeigt Callouts pro Spieler an', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options

    options.onPlayerPositionChange?.({
      playerId: 'player-1',
      position: new Position(0.5, 0.5),
      callout: 'Middle',
      calloutMatchType: 'exact',
    })
    options.onPlayerPositionChange?.({
      playerId: 'player-2',
      position: new Position(0.6, 0.4),
      callout: 'BombsiteA',
      calloutMatchType: 'nearest',
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="callout-status-player-1"]').text()).toContain(
      i18n.global.t('editor.calloutDetected', { name: 'Middle' }),
    )
    expect(wrapper.get('[data-testid="callout-status-player-2"]').text()).toContain(
      i18n.global.t('editor.nearestCalloutDetected', { name: 'BombsiteA' }),
    )

    wrapper.unmount()
  })

  it('zeigt an, wenn kein Callout erkannt wurde', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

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

    expect(wrapper.get('[data-testid="callout-status-player-1"]').text()).toContain(
      i18n.global.t('editor.noCalloutDetected'),
    )

    wrapper.unmount()
  })
})
