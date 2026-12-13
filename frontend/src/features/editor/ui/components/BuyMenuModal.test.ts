import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import i18n from '@/app/i18n'

import type { UtilityType } from '../../domain/valueObjects/Utility'
import BuyMenuModal from './BuyMenuModal.vue'

function mountMenu(
  props: { playerName?: string; budget?: number; ownedUtilities?: readonly UtilityType[] } = {},
) {
  return mount(BuyMenuModal, {
    props: { budget: 800, ...props },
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

    await wrapper.get('[data-testid="buy-menu-category-weapons"]').trigger('click')

    expect(
      wrapper.get('[data-testid="buy-menu-category-weapons"]').attributes('aria-pressed'),
    ).toBe('true')
    expect(wrapper.get('[data-testid="buy-menu-item-ak47"]').text()).toContain(
      i18n.global.t('editor.buyMenu.items.ak47'),
    )
    expect(wrapper.find('[data-testid="buy-menu-item-smoke"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('deaktiviert Items, die das Budget überschreiten', async () => {
    const wrapper = mountMenu()

    await wrapper.get('[data-testid="buy-menu-category-weapons"]').trigger('click')

    expect(wrapper.get('[data-testid="buy-menu-item-ak47"]').attributes('disabled')).toBeDefined()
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

  it('schließt über Fertig', async () => {
    const wrapper = mountMenu()

    await wrapper.get('[data-testid="buy-menu-done"]').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)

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
