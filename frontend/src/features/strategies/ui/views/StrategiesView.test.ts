import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'
import type { StrategySummary } from '@/shared/api/types'

import * as strategyService from '../../services/strategyService'
import StrategiesView from './StrategiesView.vue'

const push = vi.hoisted(() => vi.fn())
const route = vi.hoisted(() => ({ query: {} as Record<string, string> }))

vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof import('vue-router')>('vue-router')

  return {
    ...actual,
    useRouter: () => ({ push }),
    useRoute: () => route,
  }
})

vi.mock('../../services/strategyService')

function strategy(overrides: Partial<StrategySummary> = {}): StrategySummary {
  return {
    id: 'strategy-1',
    name: 'Mirage A Execute',
    mapId: 'de_mirage',
    updatedAt: '2026-12-12T10:00:00.000Z',
    version: 1,
    ...overrides,
  }
}

function mountView() {
  return mount(StrategiesView, {
    global: { plugins: [i18n, createPinia()] },
  })
}

describe('StrategiesView', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    route.query = {}
    vi.mocked(strategyService.listStrategies).mockResolvedValue([])
  })

  it('zeigt den Leerzustand', async () => {
    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.text()).toContain(i18n.global.t('strategies.empty'))
    expect(wrapper.find('[data-testid="strategy-item"]').exists()).toBe(false)

    wrapper.unmount()
  })

  it('zeigt Strategien mit Map, Datum und Version', async () => {
    vi.mocked(strategyService.listStrategies).mockResolvedValue([strategy()])

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.text()).toContain('Mirage A Execute')
    expect(wrapper.text()).toContain('Mirage')
    expect(wrapper.text()).toContain('Version 1')

    wrapper.unmount()
  })

  it('navigiert zur Create-View', async () => {
    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="create-strategy"]').trigger('click')

    expect(push).toHaveBeenCalledWith({ name: 'strategy-create' })

    wrapper.unmount()
  })

  it('zeigt nach dem Anlegen eine Erfolgsmeldung', async () => {
    route.query = { created: '1' }

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.text()).toContain(i18n.global.t('strategies.notices.created'))

    wrapper.unmount()
  })

  it('öffnet den Editor mit der Strategie-ID', async () => {
    vi.mocked(strategyService.listStrategies).mockResolvedValue([strategy()])

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="open-strategy"]').trigger('click')

    expect(push).toHaveBeenCalledWith({
      name: 'editor',
      query: { strategyId: 'strategy-1' },
    })

    wrapper.unmount()
  })

  it('übergibt bei Dust II die Dust-II-Strategie-ID', async () => {
    vi.mocked(strategyService.listStrategies).mockResolvedValue([
      strategy({ id: 'strategy-dust2', mapId: 'de_dust2' }),
    ])

    const wrapper = mountView()

    await flushPromises()

    await wrapper.get('[data-testid="open-strategy"]').trigger('click')

    expect(push).toHaveBeenCalledWith({
      name: 'editor',
      query: { strategyId: 'strategy-dust2' },
    })

    wrapper.unmount()
  })

  it('löscht eine Strategie erst nach Bestätigung', async () => {
    vi.mocked(strategyService.listStrategies).mockResolvedValue([strategy()])
    vi.mocked(strategyService.deleteStrategy).mockResolvedValue(null)

    const wrapper = mountView()

    await flushPromises()

    const deleteButton = wrapper.get('[data-testid="delete-strategy"]')

    await deleteButton.trigger('click')
    expect(strategyService.deleteStrategy).not.toHaveBeenCalled()
    expect(deleteButton.text()).toBe(i18n.global.t('strategies.deleteConfirm'))

    await deleteButton.trigger('click')
    await flushPromises()

    expect(strategyService.deleteStrategy).toHaveBeenCalledWith('strategy-1')
    expect(wrapper.text()).toContain(i18n.global.t('strategies.notices.deleted'))
    expect(wrapper.find('[data-testid="strategy-item"]').exists()).toBe(false)

    wrapper.unmount()
  })
})
