import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import i18n from '@/app/i18n'

import { Step } from '../../domain/entities/strategy/Step'
import StepItem from './StepItem.vue'

function step(id = 'step-1', name = 'Setup'): Step {
  return new Step(id, name, 1)
}

function mountItem(props: Partial<InstanceType<typeof StepItem>['$props']> = {}) {
  return mount(StepItem, {
    props: {
      step: step(),
      index: 0,
      active: false,
      canDelete: true,
      ...props,
    },
    global: { plugins: [i18n], stubs: { teleport: true } },
  })
}

describe('StepItem', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('zeigt Nummer, Name und den aktiven Zustand', () => {
    const wrapper = mountItem({ active: true, index: 1, step: step('step-2', 'Execute') })

    expect(wrapper.text()).toContain('2')
    expect(wrapper.text()).toContain('Execute')
    expect(wrapper.get('[aria-current="step"]').text()).toContain('Execute')
    expect(wrapper.get('.step-item__active-mark').attributes('aria-hidden')).toBe('true')
  })

  it('wählt den Schritt über die Schaltfläche aus', async () => {
    const wrapper = mountItem()

    await wrapper.get('.step-item__select').trigger('click')

    expect(wrapper.emitted('select')).toHaveLength(1)
  })

  it('öffnet das Kontextmenü ohne den Schritt auszuwählen', async () => {
    const wrapper = mountItem()

    await wrapper.get('.step-item__menu-trigger').trigger('click')

    expect(wrapper.get('.step-item__menu-trigger').attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('meldet die Kontextmenü-Aktionen', async () => {
    const wrapper = mountItem()

    await wrapper.get('.step-item__menu-trigger').trigger('click')
    await wrapper.findAll('[role="menuitem"]')[0]!.trigger('click')
    expect(wrapper.emitted('rename')).toHaveLength(1)

    await wrapper.get('.step-item__menu-trigger').trigger('click')
    await wrapper.findAll('[role="menuitem"]')[1]!.trigger('click')
    expect(wrapper.emitted('duplicate')).toHaveLength(1)

    await wrapper.get('.step-item__menu-trigger').trigger('click')
    await wrapper.findAll('[role="menuitem"]')[2]!.trigger('click')
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it('deaktiviert Löschen beim letzten Schritt', async () => {
    const wrapper = mountItem({ canDelete: false })

    await wrapper.get('.step-item__menu-trigger').trigger('click')

    const deleteButton = wrapper.findAll('[role="menuitem"]')[2]!

    expect(deleteButton.attributes('disabled')).toBeDefined()
    expect(deleteButton.attributes('title')).toBe(
      i18n.global.t('editor.stepNavigation.deleteLastHint'),
    )
  })

  it('schließt das Kontextmenü mit Escape', async () => {
    const wrapper = mountItem()

    await wrapper.get('.step-item__menu-trigger').trigger('click')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })
})
