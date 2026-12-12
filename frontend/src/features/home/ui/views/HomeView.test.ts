import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import i18n from '@/app/i18n'

import HomeView from './HomeView.vue'

const push = vi.hoisted(() => vi.fn())

vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof import('vue-router')>('vue-router')

  return {
    ...actual,
    useRouter: () => ({ push }),
  }
})

describe('HomeView', () => {
  beforeEach(() => {
    push.mockReset()
  })

  it('zeigt Hero und Feature-Hinweise', () => {
    const wrapper = mount(HomeView, {
      global: { plugins: [i18n] },
    })

    expect(wrapper.text()).toContain(i18n.global.t('home.title'))
    expect(wrapper.text()).toContain(i18n.global.t('home.features.editor.title'))
    expect(wrapper.text()).toContain(i18n.global.t('home.features.teams.title'))

    wrapper.unmount()
  })

  it('navigiert zur Anmeldung und Registrierung', async () => {
    const wrapper = mount(HomeView, {
      global: { plugins: [i18n] },
    })

    const buttons = wrapper.findAll('button')
    const signIn = buttons.find((button) => button.text() === i18n.global.t('auth.signIn'))
    const signUp = buttons.find((button) => button.text() === i18n.global.t('auth.signUp'))

    await signIn!.trigger('click')
    await signUp!.trigger('click')

    expect(push).toHaveBeenNthCalledWith(1, { name: 'sign-in' })
    expect(push).toHaveBeenNthCalledWith(2, { name: 'sign-up' })

    wrapper.unmount()
  })
})
