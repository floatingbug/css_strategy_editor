import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import i18n from '@/app/i18n'

import type { PlayerPurchaseSummary } from '../../application/models/PlayerPurchase'
import { PlayerState } from '../../domain/entities/strategy/PlayerState'
import { Step } from '../../domain/entities/strategy/Step'
import { UtilityInventory } from '../../domain/valueObjects/UtilityInventory'
import { WeaponInventory } from '../../domain/valueObjects/WeaponInventory'
import StepPropertiesPanel from './StepPropertiesPanel.vue'

interface PanelProps {
  step: Step
  playerRows: readonly {
    id: string
    name: string
    status: string
    color: string
    state: PlayerState | null
    purchases?: PlayerPurchaseSummary | null
  }[]
  botRows: readonly {
    id: string
    name: string
    status: string
  }[]
  botError?: string
  botNotice?: string
  botBusy?: boolean
  selectedPlayerId?: string | null
  canBuyEquipment?: boolean
  canEditStartingMoney?: boolean
  colorSaving?: boolean
  colorError?: string
  saving?: boolean
  error?: string
  notice?: string
}

function mountPanel(overrides: Partial<PanelProps> = {}) {
  return mount(StepPropertiesPanel, {
    props: {
      step: new Step('step-1', 'Setup', 1),
      playerRows: [
        {
          id: 'player-1',
          name: 'Entry',
          status: 'Callout: Middle',
          color: '#f59e0b',
          state: null,
        },
      ],
      botRows: [{ id: 'bot-1', name: 'CT 1', status: 'Callout: Middle' }],
      ...overrides,
    },
    global: { plugins: [i18n] },
  })
}

function playerState(): PlayerState {
  return new PlayerState(
    'player-1',
    60,
    80,
    3200,
    true,
    false,
    [new WeaponInventory('ak47', 20, 90)],
    [new UtilityInventory('smoke', 1), new UtilityInventory('flashbang', 2)],
    'ak47',
  )
}

describe('StepPropertiesPanel', () => {
  it('zeigt Name und Callout der Bots ohne Koordinaten', () => {
    const wrapper = mountPanel()

    expect(wrapper.get('.step-panel__title').text()).toBe(
      i18n.global.t('editor.stepPropertiesTitle'),
    )
    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Setup')
    expect(wrapper.find('#step-order').exists()).toBe(false)
    expect(wrapper.get('[data-testid="callout-status-player-1"]').text()).toContain(
      'Callout: Middle',
    )

    const botRow = wrapper.get('[data-testid="bot-position-bot-1"]')

    expect(botRow.text()).toContain('CT 1')
    expect(botRow.text()).toContain('Callout: Middle')
    expect(botRow.text()).not.toMatch(/x\s*0\.75/)
    expect(botRow.text()).not.toContain('y 0.35')

    wrapper.unmount()
  })

  it('zeigt einen Hinweis, wenn noch keine Bots angelegt sind', () => {
    const wrapper = mountPanel({ botRows: [] })

    expect(wrapper.text()).toContain(i18n.global.t('editor.bots.empty'))

    wrapper.unmount()
  })

  it('meldet Bot-Aktionen', async () => {
    const wrapper = mountPanel()

    await wrapper.get('[data-testid="add-bot"]').trigger('click')
    await wrapper.get('[data-testid="rename-bot-bot-1"]').trigger('click')
    await wrapper.get('[data-testid="delete-bot-bot-1"]').trigger('click')

    expect(wrapper.emitted('addBot')).toHaveLength(1)
    expect(wrapper.emitted('renameBot')).toEqual([['bot-1']])
    expect(wrapper.emitted('deleteBot')).toEqual([['bot-1']])

    wrapper.unmount()
  })

  it('deaktiviert Bot-Aktionen während einer laufenden Änderung', () => {
    const wrapper = mountPanel({ botBusy: true })

    expect(wrapper.get('[data-testid="add-bot"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="rename-bot-bot-1"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="delete-bot-bot-1"]').attributes('disabled')).toBeDefined()

    wrapper.unmount()
  })

  it('zeigt den Status unplatzierter Bots als Text', () => {
    const wrapper = mountPanel({
      botRows: [{ id: 'bot-2', name: 'CT 2', status: 'Kein Bot platziert' }],
    })

    expect(wrapper.get('[data-testid="bot-position-bot-2"]').text()).toContain('CT 2')
    expect(wrapper.get('[data-testid="bot-position-bot-2"]').text()).toContain('Kein Bot platziert')

    wrapper.unmount()
  })

  it('sendet den Namen beim Speichern', async () => {
    const wrapper = mountPanel()

    await wrapper.get('#step-name').setValue('  Execute  ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('save')).toEqual([[{ name: 'Execute', startingMoney: null }]])

    wrapper.unmount()
  })

  it('verhindert das Speichern ohne Namen', async () => {
    const wrapper = mountPanel()

    await wrapper.get('#step-name').setValue('   ')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.text()).toContain(i18n.global.t('editor.stepNameRequired'))
    expect(wrapper.emitted('save')).toBeUndefined()

    wrapper.unmount()
  })

  it('deaktiviert das Speichern während des Speicherns', () => {
    const wrapper = mountPanel({ saving: true })

    expect(wrapper.get('form button').attributes('disabled')).toBeDefined()
    expect(wrapper.get('form button').text()).toBe(i18n.global.t('editor.savingStep'))

    wrapper.unmount()
  })

  it('zeigt das Startgeld nur im ersten Schritt', () => {
    const withField = mountPanel({ canEditStartingMoney: true })

    expect(withField.find('#step-starting-money').exists()).toBe(true)
    withField.unmount()

    const withoutField = mountPanel()

    expect(withoutField.find('#step-starting-money').exists()).toBe(false)
    withoutField.unmount()
  })

  it('sendet ein geändertes Startgeld beim Speichern', async () => {
    const wrapper = mountPanel({
      canEditStartingMoney: true,
      step: new Step('step-1', 'Setup', 1, [], [], [], [playerState()]),
    })

    expect((wrapper.get('#step-starting-money').element as HTMLInputElement).value).toBe('3200')

    await wrapper.get('#step-starting-money').setValue('4000')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('save')).toEqual([[{ name: 'Setup', startingMoney: 4000 }]])

    wrapper.unmount()
  })

  it('speichert das Startgeld nicht mit, wenn es unverändert bleibt', async () => {
    const wrapper = mountPanel({
      canEditStartingMoney: true,
      step: new Step('step-1', 'Setup', 1, [], [], [], [playerState()]),
    })

    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('save')).toEqual([[{ name: 'Setup', startingMoney: null }]])

    wrapper.unmount()
  })

  it('verhindert das Speichern bei ungültigem Startgeld', async () => {
    const wrapper = mountPanel({
      canEditStartingMoney: true,
      step: new Step('step-1', 'Setup', 1, [], [], [], [playerState()]),
    })

    for (const invalid of ['', '-1', '1000.5', '20000']) {
      await wrapper.get('#step-starting-money').setValue(invalid)
      await wrapper.get('form').trigger('submit')

      expect(wrapper.text()).toContain(i18n.global.t('editor.startingMoneyInvalid'))
    }

    expect(wrapper.emitted('save')).toBeUndefined()

    wrapper.unmount()
  })

  it('zeigt Fehler- und Erfolgsmeldungen', () => {
    const wrapper = mountPanel({
      error: i18n.global.t('strategies.errors.conflict'),
      notice: i18n.global.t('editor.stepSaved'),
    })

    expect(wrapper.get('[role="alert"]').text()).toBe(i18n.global.t('strategies.errors.conflict'))
    expect(wrapper.get('[role="status"]').text()).toBe(i18n.global.t('editor.stepSaved'))

    wrapper.unmount()
  })

  it('übernimmt die Werte eines anderen Schritts', async () => {
    const wrapper = mountPanel()

    await wrapper.setProps({ step: new Step('step-2', 'Execute', 4, [], []) })

    expect((wrapper.get('#step-name').element as HTMLInputElement).value).toBe('Execute')

    wrapper.unmount()
  })

  it('emittiert die Spielerauswahl beim Klick auf eine Zeile', async () => {
    const wrapper = mountPanel()

    await wrapper.get('[data-testid="callout-status-player-1"]').trigger('click')

    expect(wrapper.emitted('selectPlayer')).toEqual([['player-1']])

    wrapper.unmount()
  })

  it('markiert den ausgewählten Spieler', () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1' })

    const row = wrapper.get('[data-testid="callout-status-player-1"]')

    expect(row.attributes('aria-expanded')).toBe('true')
    expect(row.attributes('aria-controls')).toBe('player-properties-player-1')

    wrapper.unmount()
  })

  it('markiert ohne Auswahl keinen Spieler', () => {
    const wrapper = mountPanel()

    expect(wrapper.get('[data-testid="callout-status-player-1"]').attributes('aria-expanded')).toBe(
      'false',
    )
    expect(wrapper.find('[data-testid="player-properties"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('zeigt den Farbpunkt des Spielers in der Zeile', () => {
    const wrapper = mountPanel()

    const dot = wrapper.get('.step-panel__player-dot')

    expect(dot.attributes('style')).toContain('background-color: rgb(245, 158, 11)')

    wrapper.unmount()
  })

  it('klappt die Eigenschaften unter der ausgewählten Zeile auf', () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1' })

    const row = wrapper.get('[data-testid="callout-status-player-1"]')
    const properties = wrapper.get('[data-testid="player-properties"]')

    expect(row.element.parentElement).toBe(properties.element.parentElement)
    expect(properties.attributes('id')).toBe('player-properties-player-1')
    expect(properties.attributes('role')).toBe('group')
    expect(wrapper.findAll('.step-panel__section')).toHaveLength(2)

    wrapper.unmount()
  })

  it('zeigt die Farbpalette für den ausgewählten Spieler', () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1' })

    expect(wrapper.get('[data-testid="player-properties"]').text()).toContain(
      i18n.global.t('editor.playerPropertiesTitle'),
    )
    expect(wrapper.findAll('.step-panel__color')).toHaveLength(6)
    expect(
      wrapper
        .get(`[aria-label="${i18n.global.t('editor.playerColors.orange')}"]`)
        .attributes('aria-pressed'),
    ).toBe('true')

    wrapper.unmount()
  })

  it('emittiert die gewählte Spielerfarbe', async () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1' })

    await wrapper.get(`[aria-label="${i18n.global.t('editor.playerColors.sky')}"]`).trigger('click')

    expect(wrapper.emitted('selectPlayerColor')).toEqual([['#38bdf8']])

    wrapper.unmount()
  })

  it('deaktiviert die Farbauswahl während des Speicherns und zeigt Fehler', () => {
    const wrapper = mountPanel({
      selectedPlayerId: 'player-1',
      colorSaving: true,
      colorError: i18n.global.t('strategies.errors.conflict'),
    })

    expect(wrapper.get('.step-panel__color').attributes('disabled')).toBeDefined()
    expect(wrapper.get('.step-panel__message--error').text()).toBe(
      i18n.global.t('strategies.errors.conflict'),
    )

    wrapper.unmount()
  })

  it('zeigt den Spielerzustand des ausgewählten Spielers', () => {
    const wrapper = mountPanel({
      selectedPlayerId: 'player-1',
      canBuyEquipment: true,
      playerRows: [
        {
          id: 'player-1',
          name: 'Entry',
          status: 'Callout: Middle',
          color: '#f59e0b',
          state: playerState(),
        },
      ],
    })

    expect(wrapper.get('[data-testid="player-state-title"]').text()).toBe(
      i18n.global.t('editor.playerStateTitle'),
    )
    expect(wrapper.get('[data-testid="player-state-health"]').text()).toBe('60')
    expect(wrapper.get('[data-testid="player-state-armor"]').text()).toBe('80')
    expect(wrapper.get('[data-testid="player-state-money"]').text()).toBe('$3200')
    expect(wrapper.get('[data-testid="player-state"]').text()).toContain(
      i18n.global.t('editor.buyMenu.items.ak47'),
    )
    expect(wrapper.get('[data-testid="player-state"]').text()).toContain(
      i18n.global.t('editor.ammoValue', { magazine: 20, reserve: 90 }),
    )
    expect(wrapper.get('[data-testid="player-state"]').text()).toContain(
      i18n.global.t('editor.utilityTypes.smoke'),
    )
    expect(wrapper.get('[data-testid="player-state"]').text()).toContain('×2')

    wrapper.unmount()
  })

  it('zeigt Hinweise, wenn kein Zustand vorliegt', () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1' })

    expect(wrapper.get('[data-testid="player-state-health"]').text()).toBe('–')
    expect(wrapper.get('[data-testid="player-state"]').text()).toContain(
      i18n.global.t('editor.noWeapons'),
    )
    expect(wrapper.get('[data-testid="player-state"]').text()).toContain(
      i18n.global.t('editor.noUtilities'),
    )

    wrapper.unmount()
  })

  it('zeigt die Käufe des ausgewählten Spielers', () => {
    const wrapper = mountPanel({
      selectedPlayerId: 'player-1',
      playerRows: [
        {
          id: 'player-1',
          name: 'Entry',
          status: 'Callout: Middle',
          color: '#f59e0b',
          state: playerState(),
          purchases: {
            items: [
              { kind: 'utility', id: 'smoke', amount: 1 },
              { kind: 'utility', id: 'flashbang', amount: 2 },
              { kind: 'weapon', id: 'ak47', amount: 1 },
              { kind: 'armor', amount: 1 },
              { kind: 'helmet', amount: 1 },
              { kind: 'defuseKit', amount: 1 },
            ],
            spent: 800,
          },
        },
      ],
    })

    const purchases = wrapper.get('[data-testid="player-purchases"]').text()

    expect(wrapper.get('[data-testid="player-state"]').text()).toContain(
      i18n.global.t('editor.purchasesTitle'),
    )
    expect(purchases).toContain(i18n.global.t('editor.utilityTypes.smoke'))
    expect(purchases).toContain(i18n.global.t('editor.utilityTypes.flashbang'))
    expect(purchases).toContain(i18n.global.t('editor.buyMenu.items.ak47'))
    expect(purchases).toContain(i18n.global.t('editor.armor'))
    expect(purchases).toContain(i18n.global.t('editor.helmet'))
    expect(purchases).toContain(i18n.global.t('editor.defuseKit'))
    expect(wrapper.get('[data-testid="player-purchases-spent"]').text()).toBe(
      i18n.global.t('editor.purchasesSpent', { money: '$800' }),
    )

    wrapper.unmount()
  })

  it('zeigt keine Käufe, wenn der Spieler nichts gekauft hat', () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1' })

    expect(wrapper.find('[data-testid="player-purchases"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="player-purchases-spent"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('lässt den Betrag weg, wenn er sich nicht ableiten lässt', () => {
    const wrapper = mountPanel({
      selectedPlayerId: 'player-1',
      playerRows: [
        {
          id: 'player-1',
          name: 'Entry',
          status: 'Callout: Middle',
          color: '#f59e0b',
          state: playerState(),
          purchases: {
            items: [{ kind: 'utility', id: 'smoke', amount: 1 }],
            spent: null,
          },
        },
      ],
    })

    expect(wrapper.find('[data-testid="player-purchases"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="player-purchases-spent"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('zeigt den Kaufmenü-Button nur, wenn Kaufen erlaubt ist', () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1' })

    expect(wrapper.find('[data-testid="open-buy-menu"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('emittiert das Öffnen des Kaufmenüs', async () => {
    const wrapper = mountPanel({ selectedPlayerId: 'player-1', canBuyEquipment: true })

    const button = wrapper.get('[data-testid="open-buy-menu"]')

    expect(button.text()).toBe(i18n.global.t('editor.buyUtilities'))

    await button.trigger('click')

    expect(wrapper.emitted('openBuyMenu')).toEqual([[]])

    wrapper.unmount()
  })
})
