import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'
import type { EquipmentCatalog } from '@/shared/api/types'

import { PlayerState } from '../../domain/entities/strategy/PlayerState'
import { Bot } from '../../domain/entities/strategy/Bot'
import { Strategy } from '../../domain/entities/strategy/Strategy'
import { Step } from '../../domain/entities/strategy/Step'
import { Team } from '../../domain/entities/strategy/Team'
import type { TeamSide } from '../../domain/entities/strategy/Team'
import { TeamPlayer } from '../../domain/entities/strategy/TeamPlayer'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { Position } from '../../domain/valueObjects/Position'
import { UtilityInventory } from '../../domain/valueObjects/UtilityInventory'
import type { PlayerPositionChange } from '../../canvas/Editor'
import type { BotPositionChange } from '../../application/models/BotPositionChange'

const routeMock = vi.hoisted(() => ({
  query: {} as Record<string, string>,
}))

const strategyControllerMock = vi.hoisted(() => {
  const loadStrategy = vi.fn()
  const updateStep = vi.fn()
  const createStep = vi.fn()
  const duplicateStep = vi.fn()
  const deleteStep = vi.fn()
  const updatePlayer = vi.fn()
  const loadEquipmentCatalog = vi.fn()
  const purchaseEquipment = vi.fn()
  const createBot = vi.fn()
  const updateBot = vi.fn()
  const deleteBot = vi.fn()

  class StrategyController {
    readonly loadStrategy = loadStrategy
    readonly updateStep = updateStep
    readonly createStep = createStep
    readonly duplicateStep = duplicateStep
    readonly deleteStep = deleteStep
    readonly updatePlayer = updatePlayer
    readonly loadEquipmentCatalog = loadEquipmentCatalog
    readonly purchaseEquipment = purchaseEquipment
    readonly createBot = createBot
    readonly updateBot = updateBot
    readonly deleteBot = deleteBot
  }

  return {
    StrategyController,
    loadStrategy,
    updateStep,
    createStep,
    duplicateStep,
    deleteStep,
    updatePlayer,
    loadEquipmentCatalog,
    purchaseEquipment,
    createBot,
    updateBot,
    deleteBot,
  }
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
  const setStep = vi.fn()

  class Editor {
    static instances: Editor[] = []

    readonly init = init
    readonly resize = resize
    readonly destroy = destroy
    readonly setPlayerColor = setPlayerColor
    readonly setStep = setStep

    readonly options: {
      strategy?: Strategy
      onPlayerPositionChange?: (change: PlayerPositionChange) => void
      onBotPositionChange?: (change: BotPositionChange) => void
      onPlayerSelect?: (playerId: string) => void
      onStrategyUpdated?: (strategyId: string) => void
    }

    constructor(
      options: {
        strategy?: Strategy
        onPlayerPositionChange?: (change: PlayerPositionChange) => void
        onBotPositionChange?: (change: BotPositionChange) => void
        onPlayerSelect?: (playerId: string) => void
        onStrategyUpdated?: (strategyId: string) => void
      } = {},
    ) {
      this.options = options
      Editor.instances.push(this)
    }
  }

  return { Editor, init, resize, destroy, setPlayerColor, setStep }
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
  side = 'T',
  bots = [],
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
  side?: TeamSide
  bots?: Bot[]
  players?: TeamPlayer[]
  steps?: Step[]
} = {}): Strategy {
  return new Strategy(
    'strategy-1',
    'Dust2 Execute',
    mapId,
    new Team('team-1', side, players),
    bots,
    steps,
    '2026-12-12T10:00:00.000Z',
    '2026-12-12T10:00:00.000Z',
    1,
  )
}

describe('EditorView', () => {
  const equipmentCatalog: EquipmentCatalog = {
    startingMoney: 800,
    categories: [
      {
        id: 'utilities',
        items: [
          {
            id: 'smoke',
            price: 300,
            side: 'both',
            utilityType: 'smoke',
            purchases: [{ type: 'buy_utility', utilityType: 'smoke' }],
          },
        ],
      },
      {
        id: 'rifles',
        items: [
          {
            id: 'ak47',
            price: 2700,
            side: 'T',
            purchases: [{ type: 'buy_weapon', weaponId: 'ak47' }],
          },
        ],
      },
      { id: 'armor', items: [] },
      { id: 'equipment', items: [] },
    ],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    routeMock.query = {}
    strategyControllerMock.loadStrategy.mockReset()
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: null,
      errorKey: 'editor.strategyLoadFailed',
    })
    strategyControllerMock.updateStep.mockReset()
    strategyControllerMock.createStep.mockReset()
    strategyControllerMock.duplicateStep.mockReset()
    strategyControllerMock.deleteStep.mockReset()
    strategyControllerMock.updatePlayer.mockReset()
    strategyControllerMock.loadEquipmentCatalog.mockReset()
    strategyControllerMock.loadEquipmentCatalog.mockResolvedValue({
      catalog: equipmentCatalog,
      errorKey: null,
    })
    strategyControllerMock.purchaseEquipment.mockReset()
    strategyControllerMock.purchaseEquipment.mockResolvedValue({
      strategy: null,
      errorKey: 'strategies.errors.generic',
    })
    strategyControllerMock.createBot.mockReset()
    strategyControllerMock.updateBot.mockReset()
    strategyControllerMock.deleteBot.mockReset()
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
    expect(wrapper.find('.step-panel').text()).toContain(i18n.global.t('editor.bots.empty'))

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
    await flushPromises()

    expect(strategyControllerMock.loadEquipmentCatalog).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[role="dialog"]').text()).toContain(i18n.global.t('editor.buyMenu.title'))
    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('editor.buyMenu.subtitle', { name: 'Entry' }),
    )
    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('editor.buyMenu.items.smoke'),
    )
    expect(wrapper.get('[data-testid="buy-menu-remaining"]').text()).toBe('$3200')

    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()

    expect(strategyControllerMock.loadEquipmentCatalog).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('bietet im Kaufmenü nur die Ausrüstung der Team-Seite an', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity({ side: 'CT' }),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="buy-menu-category-rifles"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="buy-menu-item-ak47"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('zeigt einen Fehler, wenn der Ausrüstungs-Katalog nicht geladen werden kann', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })
    strategyControllerMock.loadEquipmentCatalog.mockResolvedValueOnce({
      catalog: null,
      errorKey: 'strategies.errors.network',
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('editor.buyMenu.loadError'),
    )

    await wrapper.get('[data-testid="buy-menu-retry"]').trigger('click')
    await flushPromises()

    expect(strategyControllerMock.loadEquipmentCatalog).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-testid="buy-menu-item-smoke"]').exists()).toBe(true)

    wrapper.unmount()
  })

  it('kauft die Auswahl über das Kaufmenü', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.purchaseEquipment.mockResolvedValue({
      strategy,
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="buy-menu-item-smoke"]').trigger('click')
    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')
    await flushPromises()

    expect(strategyControllerMock.purchaseEquipment).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      playerId: 'player-1',
      items: [{ itemId: 'smoke' }],
    })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.get('.step-panel__message').text()).toBe(
      i18n.global.t('editor.buyMenu.purchased'),
    )

    wrapper.unmount()
  })

  it('zeigt die Käufe des Schritts nach dem Kauf im Spieler-Panel', async () => {
    routeMock.query = { strategyId: 'strategy-1' }

    const strategy = strategyEntity()

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.purchaseEquipment.mockResolvedValue({
      strategy: strategyEntity({
        steps: [
          new Step(
            'step-1',
            'Setup',
            1,
            [new PlayerPosition('player-1', new Position(0.25, 0.75))],
            [],
            [],
            [new PlayerState('player-1', 100, 0, 3200, false, false, [], [], null)],
            [],
            [{ type: 'buy_utility', playerId: 'player-1', utilityType: 'smoke' }],
          ),
          new Step(
            'step-2',
            'Execute',
            2,
            [],
            [],
            [],
            [
              new PlayerState(
                'player-1',
                100,
                0,
                2900,
                false,
                false,
                [],
                [new UtilityInventory('smoke', 1)],
                null,
              ),
            ],
          ),
        ],
      }),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="buy-menu-item-smoke"]').trigger('click')
    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="player-purchases"]').text()).toContain(
      i18n.global.t('editor.utilityTypes.smoke'),
    )
    expect(wrapper.get('[data-testid="player-purchases-spent"]').text()).toBe(
      i18n.global.t('editor.purchasesSpent', { money: '$300' }),
    )

    wrapper.unmount()
  })

  it('zeigt einen Fehler, wenn der Kauf fehlschlägt', async () => {
    routeMock.query = { strategyId: 'strategy-1' }

    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })
    strategyControllerMock.purchaseEquipment.mockResolvedValue({
      strategy: null,
      errorKey: 'strategies.errors.invalidInput',
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-testid="buy-menu-item-smoke"]').trigger('click')
    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('editor.buyMenu.purchaseError'),
    )
    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('strategies.errors.invalidInput'),
    )

    wrapper.unmount()
  })

  it('berechnet das Kaufbudget aus dem Folgeschritt', async () => {
    routeMock.query = { strategyId: 'strategy-1' }

    const strategy = strategyEntity({
      steps: [
        new Step(
          'step-1',
          'Setup',
          1,
          [new PlayerPosition('player-1', new Position(0.25, 0.75))],
          [],
          [],
          [new PlayerState('player-1', 100, 0, 3200, false, false, [], [], null)],
        ),
        new Step(
          'step-2',
          'Execute',
          2,
          [new PlayerPosition('player-1', new Position(0.5, 0.5))],
          [],
          [],
          [
            new PlayerState(
              'player-1',
              100,
              0,
              500,
              false,
              false,
              [],
              [new UtilityInventory('smoke', 1)],
              null,
            ),
          ],
        ),
      ],
    })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')
    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="buy-menu-remaining"]').text()).toBe('$500')
    expect(wrapper.get('[data-testid="buy-menu-item-smoke"]').attributes('disabled')).toBeDefined()

    wrapper.unmount()
  })

  it('bietet ohne Folgeschritt das Kaufmenü an und rechnet mit dem Schritt selbst', async () => {
    routeMock.query = { strategyId: 'strategy-1' }

    const strategy = strategyEntity({
      steps: [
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
    })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')

    expect(wrapper.find('[data-testid="open-buy-menu"]').exists()).toBe(true)

    await wrapper.get('[data-testid="open-buy-menu"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="dialog"]').text()).toContain(i18n.global.t('editor.buyMenu.title'))
    expect(wrapper.get('[data-testid="buy-menu-remaining"]').text()).toBe('$3200')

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

  it('speichert das Startgeld des ersten Schritts', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })
    strategyControllerMock.updateStep.mockResolvedValue({
      strategy: strategyEntity({
        steps: [
          new Step('step-2', 'Execute', 2),
          new Step(
            'step-1',
            'Setup',
            1,
            [new PlayerPosition('player-1', new Position(0.25, 0.75))],
            [],
            [],
            [new PlayerState('player-1', 100, 0, 4000, false, false, [], [], null)],
          ),
        ],
      }),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('#step-starting-money').setValue('4000')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(strategyControllerMock.updateStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
      name: 'Setup',
      order: 1,
      startingMoney: 4000,
    })
    expect(wrapper.get('.step-panel').text()).toContain(i18n.global.t('editor.stepSaved'))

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

  it('zeigt die Step-Navigation und wechselt die Karte auf den gewählten Schritt', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('1 / 2')
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup')

    await wrapper.findAll('.step-item__select')[1]!.trigger('click')

    const selected = strategy.steps.find((step) => step.id === 'step-2')

    expect(editorMock.setStep).toHaveBeenCalledWith(selected)
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Execute')
    expect(strategyControllerMock.updateStep).not.toHaveBeenCalled()

    wrapper.unmount()
  })

  it('wechselt mit Previous und Next zwischen den Schritten', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    strategyControllerMock.loadStrategy.mockResolvedValue({
      strategy: strategyEntity(),
      errorKey: null,
    })

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.get('[data-testid="previous-step"]').attributes('disabled')).toBeDefined()

    await wrapper.get('[data-testid="next-step"]').trigger('click')

    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('2 / 2')
    expect(wrapper.get('[data-testid="next-step"]').attributes('disabled')).toBeDefined()

    await wrapper.get('[data-testid="previous-step"]').trigger('click')

    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('1 / 2')

    wrapper.unmount()
  })

  it('legt einen Schritt an und wählt ihn aus', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const added = new Step('step-3', 'New Step', 3)
    const strategy = strategyEntity()
    const updated = strategyEntity({
      steps: [...strategy.steps, added],
    })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.createStep.mockResolvedValue({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="add-step"]').trigger('click')
    await flushPromises()

    expect(strategyControllerMock.createStep).toHaveBeenCalledWith({ strategyId: 'strategy-1' })
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('New Step')
    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('3 / 3')
    expect(wrapper.text()).toContain(i18n.global.t('editor.stepNavigation.created'))

    wrapper.unmount()
  })

  it('legt einen Bot an und zeigt ihn im Panel', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()
    const updated = strategyEntity({ bots: [new Bot('bot-1', 'Bot 1')] })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.createBot.mockResolvedValue({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="add-bot"]').trigger('click')
    await flushPromises()

    expect((wrapper.get('#bot-name').element as HTMLInputElement).value).toBe('Bot 1')

    await wrapper.get('form.step-dialog').trigger('submit')
    await flushPromises()

    expect(strategyControllerMock.createBot).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      name: 'Bot 1',
    })
    expect(wrapper.get('[data-testid="bot-position-bot-1"]').text()).toContain('Bot 1')
    expect(wrapper.text()).toContain(i18n.global.t('editor.bots.created'))

    wrapper.unmount()
  })

  it('benennt einen Bot über das Panel um', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity({ bots: [new Bot('bot-1', 'Enemy 1')] })
    const updated = strategyEntity({ bots: [new Bot('bot-1', 'Geist')] })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.updateBot.mockResolvedValue({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="rename-bot-bot-1"]').trigger('click')
    await flushPromises()

    expect((wrapper.get('#bot-name').element as HTMLInputElement).value).toBe('Enemy 1')

    await wrapper.get('#bot-name').setValue('Geist')
    await wrapper.get('form.step-dialog').trigger('submit')
    await flushPromises()

    expect(strategyControllerMock.updateBot).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      botId: 'bot-1',
      name: 'Geist',
    })
    expect(wrapper.get('[data-testid="bot-position-bot-1"]').text()).toContain('Geist')
    expect(wrapper.text()).toContain(i18n.global.t('editor.bots.renamed'))

    wrapper.unmount()
  })

  it('löscht einen Bot nach Bestätigung', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity({ bots: [new Bot('bot-1', 'Enemy 1')] })
    const updated = strategyEntity({ bots: [] })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.deleteBot.mockResolvedValue({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="delete-bot-bot-1"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('editor.bots.deleteTitle'),
    )

    await wrapper.get('[data-testid="confirm-delete-bot"]').trigger('click')
    await flushPromises()

    expect(strategyControllerMock.deleteBot).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      botId: 'bot-1',
    })
    expect(wrapper.find('[data-testid="bot-position-bot-1"]').exists()).toBe(false)
    expect(wrapper.text()).toContain(i18n.global.t('editor.bots.deleted'))

    wrapper.unmount()
  })

  it('übernimmt Bot-Callouts aus dem Editor', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity({ bots: [new Bot('bot-1', 'Enemy 1')] })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options
    const change: BotPositionChange = {
      botId: 'bot-1',
      position: new Position(0.3, 0.4),
      callout: 'Middle',
      calloutMatchType: 'exact',
    }

    options.onBotPositionChange?.(change)
    await flushPromises()

    expect(wrapper.get('[data-testid="bot-callout-bot-1"]').text()).toContain('Middle')

    wrapper.unmount()
  })

  it('behält verschobene Spielerpositionen beim Step-Wechsel', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    const options = editorMock.Editor.instances[0]!.options
    const moved = new Position(0.55, 0.65)

    options.onPlayerPositionChange?.({
      playerId: 'player-1',
      position: moved,
      callout: 'Middle',
      calloutMatchType: 'exact',
    })
    await wrapper.vm.$nextTick()

    await wrapper.findAll('.step-item__select')[1]!.trigger('click')
    await wrapper.findAll('.step-item__select')[0]!.trigger('click')

    const lastStep = editorMock.setStep.mock.calls.at(-1)?.[0] as Step

    expect(lastStep.id).toBe('step-1')
    expect(lastStep.playerPositions.find((entry) => entry.playerId === 'player-1')?.position).toBe(
      moved,
    )

    wrapper.unmount()
  })

  it('dupliziert einen Schritt über das Kontextmenü und wählt die Kopie aus', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()
    const copy = new Step('step-1-copy', 'Setup Copy', 2)
    const updated = strategyEntity({
      steps: [
        new Step('step-2', 'Execute', 3, [new PlayerPosition('player-2', new Position(0.8, 0.2))]),
        new Step('step-1', 'Setup', 1, [new PlayerPosition('player-1', new Position(0.25, 0.75))]),
        copy,
      ],
    })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.duplicateStep.mockResolvedValue({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.findAll('.step-item__menu-trigger')[0]!.trigger('click')
    await wrapper.findAll('[role="menuitem"]')[1]!.trigger('click')
    await flushPromises()

    expect(strategyControllerMock.duplicateStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-1',
    })
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup Copy')

    wrapper.unmount()
  })

  it('löscht einen Schritt nach Bestätigung und setzt eine gültige Auswahl', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()
    const updated = strategyEntity({
      steps: [
        new Step('step-1', 'Setup', 1, [new PlayerPosition('player-1', new Position(0.25, 0.75))]),
      ],
    })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.deleteStep.mockResolvedValue({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.findAll('.step-item__select')[1]!.trigger('click')
    await wrapper.findAll('.step-item__menu-trigger')[1]!.trigger('click')
    await wrapper.findAll('[role="menuitem"]')[2]!.trigger('click')

    expect(wrapper.get('[role="dialog"]').text()).toContain(
      i18n.global.t('editor.stepNavigation.deleteTitle'),
    )

    await wrapper.get('[data-testid="confirm-delete-step"]').trigger('click')
    await flushPromises()

    expect(strategyControllerMock.deleteStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-2',
    })
    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('1 / 1')
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup')

    wrapper.unmount()
  })

  it('benennt einen nicht ausgewählten Schritt um, ohne die Auswahl zu ändern', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()
    const updated = strategyEntity({
      steps: [
        new Step('step-2', 'Execute neu', 2, [
          new PlayerPosition('player-2', new Position(0.8, 0.2)),
        ]),
        new Step('step-1', 'Setup', 1, [new PlayerPosition('player-1', new Position(0.25, 0.75))]),
      ],
    })

    strategyControllerMock.loadStrategy.mockResolvedValue({ strategy, errorKey: null })
    strategyControllerMock.updateStep.mockResolvedValue({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.findAll('.step-item__menu-trigger')[1]!.trigger('click')
    await wrapper.findAll('[role="menuitem"]')[0]!.trigger('click')
    await wrapper.get('#rename-step-name').setValue('Execute neu')
    await wrapper.get('form.step-dialog').trigger('submit')
    await flushPromises()

    expect(strategyControllerMock.updateStep).toHaveBeenCalledWith({
      strategyId: 'strategy-1',
      stepId: 'step-2',
      name: 'Execute neu',
      order: 2,
    })
    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('1 / 2')
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup')

    wrapper.unmount()
  })

  it('wählt nach einem Realtime-Update eine gültige Auswahl, wenn der Schritt gelöscht wurde', async () => {
    routeMock.query = { strategyId: 'strategy-1' }
    const strategy = strategyEntity()
    const updated = strategyEntity({
      steps: [
        new Step('step-1', 'Setup', 1, [new PlayerPosition('player-1', new Position(0.25, 0.75))]),
      ],
    })

    strategyControllerMock.loadStrategy
      .mockResolvedValueOnce({ strategy, errorKey: null })
      .mockResolvedValueOnce({ strategy: updated, errorKey: null })

    const wrapper = mountView()

    await flushPromises()

    await wrapper.findAll('.step-item__select')[1]!.trigger('click')

    editorMock.Editor.instances[0]!.options.onStrategyUpdated?.('strategy-1')
    await flushPromises()

    expect(strategyControllerMock.loadStrategy).toHaveBeenCalledTimes(2)
    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('1 / 1')
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup')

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
