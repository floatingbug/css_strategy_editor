import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import i18n from '@/app/i18n'
import type { EquipmentCatalog, EquipmentItem } from '@/shared/api/types'

import type { UtilityType } from '../../domain/valueObjects/Utility'
import BuyMenuModal from './BuyMenuModal.vue'

function item(
  id: string,
  price: number,
  utilityType?: UtilityType,
  side: EquipmentItem['side'] = 'both',
): EquipmentItem {
  return {
    id,
    price,
    side,
    ...(utilityType ? { utilityType } : {}),
    purchases: [utilityType ? { type: 'buy_utility', utilityType } : { type: 'buy_armor' }],
  }
}

const CATALOG: EquipmentCatalog = {
  startingMoney: 800,
  categories: [
    {
      id: 'utilities',
      items: [
        item('smoke', 300, 'smoke'),
        item('flashbang', 200, 'flashbang'),
        item('he', 300, 'he'),
        item('decoy', 50, 'decoy'),
      ],
    },
    {
      id: 'pistols',
      items: [item('deagle', 700)],
    },
    {
      id: 'rifles',
      items: [item('ak47', 2700, undefined, 'T')],
    },
    {
      id: 'armor',
      items: [item('kevlar', 650), item('kevlarHelmet', 1000)],
    },
    {
      id: 'equipment',
      items: [item('defuseKit', 400, undefined, 'CT'), item('zeus', 200)],
    },
  ],
}

function mountMenu(
  props: {
    playerName?: string
    budget?: number
    ownedUtilities?: readonly UtilityType[]
    catalog?: EquipmentCatalog | null
    loading?: boolean
    errorKey?: string | null
    saving?: boolean
    purchaseError?: string
  } = {},
) {
  return mount(BuyMenuModal, {
    props: {
      budget: 800,
      catalog: CATALOG,
      loading: false,
      errorKey: null,
      saving: false,
      ...props,
    },
    global: { plugins: [i18n], stubs: { teleport: true } },
  })
}

describe('BuyMenuModal', () => {
  it('zeigt Titel, Spieler und das Startbudget', () => {
    const wrapper = mountMenu({ playerName: 'Entry' })

    expect(wrapper.get('.modal__title').text()).toBe(i18n.global.t('editor.buyMenu.title'))
    expect(wrapper.text()).toContain(i18n.global.t('editor.buyMenu.subtitle', { name: 'Entry' }))
    expect(wrapper.get('[data-testid="buy-menu-spent"]').text()).toBe('$0')
    expect(wrapper.get('[data-testid="buy-menu-remaining"]').text()).toBe('$800')

    wrapper.unmount()
  })

  it('wählt eine Utility aus und reduziert den Restbetrag', async () => {
    const wrapper = mountMenu()

    await wrapper.get('[data-testid="buy-menu-item-smoke"]').trigger('click')

    expect(wrapper.get('[data-testid="buy-menu-item-smoke"]').attributes('aria-pressed')).toBe(
      'true',
    )
    expect(wrapper.get('[data-testid="buy-menu-spent"]').text()).toBe('$300')
    expect(wrapper.get('[data-testid="buy-menu-remaining"]').text()).toBe('$500')

    await wrapper.get('[data-testid="buy-menu-item-smoke"]').trigger('click')

    expect(wrapper.get('[data-testid="buy-menu-item-smoke"]').attributes('aria-pressed')).toBe(
      'false',
    )
    expect(wrapper.get('[data-testid="buy-menu-remaining"]').text()).toBe('$800')

    wrapper.unmount()
  })

  it('wechselt die Kategorie', async () => {
    const wrapper = mountMenu()

    expect(wrapper.find('[data-testid="buy-menu-item-ak47"]').exists()).toBe(false)

    await wrapper.get('[data-testid="buy-menu-category-rifles"]').trigger('click')

    expect(wrapper.get('[data-testid="buy-menu-category-rifles"]').attributes('aria-pressed')).toBe(
      'true',
    )
    expect(wrapper.get('[data-testid="buy-menu-item-ak47"]').text()).toContain(
      i18n.global.t('editor.buyMenu.items.ak47'),
    )
    expect(wrapper.find('[data-testid="buy-menu-item-smoke"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('deaktiviert Items, die das Budget überschreiten', async () => {
    const wrapper = mountMenu()

    await wrapper.get('[data-testid="buy-menu-category-rifles"]').trigger('click')

    expect(wrapper.get('[data-testid="buy-menu-item-ak47"]').attributes('disabled')).toBeDefined()

    await wrapper.get('[data-testid="buy-menu-category-pistols"]').trigger('click')

    expect(
      wrapper.get('[data-testid="buy-menu-item-deagle"]').attributes('disabled'),
    ).toBeUndefined()

    wrapper.unmount()
  })

  it('markiert bereits vorhandene Utilities als nicht wählbar', () => {
    const wrapper = mountMenu({ ownedUtilities: ['smoke'] })

    const smoke = wrapper.get('[data-testid="buy-menu-item-smoke"]')

    expect(smoke.attributes('disabled')).toBeDefined()
    expect(smoke.text()).toContain(i18n.global.t('editor.buyMenu.owned'))
    expect(wrapper.get('[data-testid="buy-menu-remaining"]').text()).toBe('$800')

    wrapper.unmount()
  })

  it('zeigt einen Ladezustand, solange der Katalog fehlt', () => {
    const wrapper = mountMenu({ catalog: null, loading: true })

    expect(wrapper.text()).toContain(i18n.global.t('editor.buyMenu.loading'))
    expect(wrapper.find('[data-testid="buy-menu-category-rifles"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('zeigt einen Fehler und lädt den Katalog auf Wunsch erneut', async () => {
    const wrapper = mountMenu({ catalog: null, errorKey: 'strategies.errors.network' })

    expect(wrapper.get('[role="alert"]').text()).toContain(
      i18n.global.t('editor.buyMenu.loadError'),
    )
    expect(wrapper.get('[role="alert"]').text()).toContain(
      i18n.global.t('strategies.errors.network'),
    )

    await wrapper.get('[data-testid="buy-menu-retry"]').trigger('click')

    expect(wrapper.emitted('reload')).toHaveLength(1)

    wrapper.unmount()
  })

  it('sendet die Auswahl über Fertig an den Kaufendpunkt', async () => {
    const wrapper = mountMenu()

    await wrapper.get('[data-testid="buy-menu-item-smoke"]').trigger('click')
    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')

    expect(wrapper.emitted('purchase')).toEqual([[[{ itemId: 'smoke' }]]])
    expect(wrapper.emitted('close')).toBeUndefined()

    wrapper.unmount()
  })

  it('schließt ohne Auswahl über Fertig', async () => {
    const wrapper = mountMenu()

    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')

    expect(wrapper.emitted('purchase')).toBeUndefined()
    expect(wrapper.emitted('close')).toHaveLength(1)

    wrapper.unmount()
  })

  it('zeigt einen Fehler beim Kauf und sperrt die Aktionen während des Speicherns', async () => {
    const wrapper = mountMenu({ purchaseError: 'Ungültige Eingabe' })

    expect(wrapper.get('[role="alert"]').text()).toContain(
      i18n.global.t('editor.buyMenu.purchaseError'),
    )
    expect(wrapper.get('[role="alert"]').text()).toContain('Ungültige Eingabe')

    await wrapper.setProps({ saving: true })

    expect(wrapper.get('[data-testid="buy-menu-done"]').attributes('disabled')).toBeDefined()

    const cancel = wrapper
      .findAll('button')
      .find((button) => button.text() === i18n.global.t('editor.buyMenu.cancel'))

    expect(cancel?.attributes('disabled')).toBeDefined()

    wrapper.unmount()
  })

  it('schließt über Abbrechen', async () => {
    const wrapper = mountMenu()
    const cancel = wrapper
      .findAll('button')
      .find((button) => button.text() === i18n.global.t('editor.buyMenu.cancel'))

    expect(cancel).toBeDefined()

    await cancel!.trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)

    wrapper.unmount()
  })
})
