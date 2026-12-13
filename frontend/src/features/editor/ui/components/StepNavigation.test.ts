import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import i18n from '@/app/i18n'

import { Step } from '../../domain/entities/strategy/Step'
import StepNavigation from './StepNavigation.vue'

function steps(): Step[] {
  return [
    new Step('step-1', 'Setup', 1),
    new Step('step-2', 'Execute', 2),
    new Step('step-3', 'Plant', 3),
  ]
}

function mountNavigation(props: Partial<InstanceType<typeof StepNavigation>['$props']> = {}) {
  return mount(StepNavigation, {
    props: {
      steps: steps(),
      selectedStepId: 'step-1',
      ...props,
    },
    global: { plugins: [i18n], stubs: { teleport: true } },
  })
}

describe('StepNavigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    })
  })

  it('zeigt alle Schritte und die Position an', () => {
    const wrapper = mountNavigation({ selectedStepId: 'step-2' })

    expect(wrapper.findAll('.step-item')).toHaveLength(3)
    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('2 / 3')
  })

  it('deaktiviert Previous beim ersten und Next beim letzten Schritt', async () => {
    const wrapper = mountNavigation()

    expect(wrapper.get('[data-testid="previous-step"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="next-step"]').attributes('disabled')).toBeUndefined()

    await wrapper.setProps({ selectedStepId: 'step-3' })

    expect(wrapper.get('[data-testid="previous-step"]').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[data-testid="next-step"]').attributes('disabled')).toBeDefined()
  })

  it('meldet Auswahl, Previous, Next und Add Step', async () => {
    const wrapper = mountNavigation({ selectedStepId: 'step-2' })

    await wrapper.findAll('.step-item__select')[2]!.trigger('click')
    await wrapper.get('[data-testid="previous-step"]').trigger('click')
    await wrapper.get('[data-testid="next-step"]').trigger('click')
    await wrapper.get('[data-testid="add-step"]').trigger('click')

    expect(wrapper.emitted('select')).toEqual([['step-3']])
    expect(wrapper.emitted('previous')).toHaveLength(1)
    expect(wrapper.emitted('next')).toHaveLength(1)
    expect(wrapper.emitted('add')).toHaveLength(1)
  })

  it('reicht die Kontextmenü-Aktionen mit dem Schritt weiter', async () => {
    const wrapper = mountNavigation()
    const target = steps()[1]!

    await wrapper.findAll('.step-item__menu-trigger')[1]!.trigger('click')
    await wrapper.findAll('[role="menuitem"]')[1]!.trigger('click')

    expect(wrapper.emitted('duplicate')).toEqual([[target]])
  })

  it('scrollt den ausgewählten Schritt in den sichtbaren Bereich', async () => {
    const wrapper = mountNavigation()

    await wrapper.setProps({ selectedStepId: 'step-2' })
    await flushPromises()

    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled()
  })

  it('zeigt bei einer leeren Strategie den Empty State und deaktiviert die Navigation', () => {
    const wrapper = mountNavigation({ steps: [], selectedStepId: null })

    expect(wrapper.text()).toContain(i18n.global.t('editor.stepNavigation.empty'))
    expect(wrapper.get('[data-testid="step-position"]').text()).toBe('0 / 0')
    expect(wrapper.get('[data-testid="previous-step"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="next-step"]').attributes('disabled')).toBeDefined()
  })
})
