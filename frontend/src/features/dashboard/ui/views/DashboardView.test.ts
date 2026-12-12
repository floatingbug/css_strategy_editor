import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

import i18n from '@/app/i18n'
import { useAuthStore } from '@/features/auth/store/authStore'

import DashboardView from './DashboardView.vue'

const push = vi.hoisted(() => vi.fn())

vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof import('vue-router')>('vue-router')

  return {
    ...actual,
    useRouter: () => ({ push }),
  }
})

function mountView() {
  const pinia = createPinia()
  const authStore = useAuthStore(pinia)

  authStore.user = {
    id: 'user-1',
    userNumber: 123456,
    name: 'Tommy',
    email: 'tommy@example.com',
  }
  authStore.status = 'authenticated'

  const wrapper = mount(DashboardView, {
    global: { plugins: [i18n, pinia] },
  })

  return wrapper
}

describe('DashboardView', () => {
  beforeEach(() => {
    push.mockReset()
  })

  it('begrüßt den angemeldeten User', () => {
    const wrapper = mountView()

    expect(wrapper.text()).toContain(i18n.global.t('dashboard.title', { name: 'Tommy' }))
    expect(wrapper.text()).toContain(i18n.global.t('dashboard.editor.title'))
    expect(wrapper.text()).toContain(i18n.global.t('dashboard.teams.title'))

    wrapper.unmount()
  })

  it('navigiert zu Editor und Teams', async () => {
    const wrapper = mountView()

    const buttons = wrapper.findAll('button')
    const editor = buttons.find(
      (button) => button.text() === i18n.global.t('dashboard.editor.action'),
    )
    const teams = buttons.find(
      (button) => button.text() === i18n.global.t('dashboard.teams.action'),
    )

    await editor!.trigger('click')
    await teams!.trigger('click')

    expect(push).toHaveBeenNthCalledWith(1, { name: 'editor' })
    expect(push).toHaveBeenNthCalledWith(2, { name: 'teams' })

    wrapper.unmount()
  })
})
