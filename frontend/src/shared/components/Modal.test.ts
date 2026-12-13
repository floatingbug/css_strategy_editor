import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import i18n from '@/app/i18n'

import Modal from './Modal.vue'

function mountModal() {
  return mount(Modal, {
    props: { title: 'Dialog' },
    slots: { default: '<p>Inhalt</p>' },
    global: { plugins: [i18n], stubs: { teleport: true } },
  })
}

describe('Modal', () => {
  it('zeigt Titel und Inhalt', () => {
    const wrapper = mountModal()

    expect(wrapper.get('[role="dialog"]').attributes('aria-modal')).toBe('true')
    expect(wrapper.get('.modal__title').text()).toBe('Dialog')
    expect(wrapper.get('.modal__body').text()).toBe('Inhalt')

    wrapper.unmount()
  })

  it('schließt über den Schließen-Button', async () => {
    const wrapper = mountModal()

    await wrapper.get(`[aria-label="${i18n.global.t('modal.close')}"]`).trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)

    wrapper.unmount()
  })

  it('schließt über die Escape-Taste', () => {
    const wrapper = mountModal()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    expect(wrapper.emitted('close')).toHaveLength(1)

    wrapper.unmount()
  })

  it('schließt beim Klick auf den Hintergrund, aber nicht im Dialog', async () => {
    const wrapper = mountModal()

    await wrapper.get('[role="dialog"]').trigger('click')

    expect(wrapper.emitted('close')).toBeUndefined()

    await wrapper.get('[data-testid="modal-overlay"]').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)

    wrapper.unmount()
  })

  it('sperrt das Scrollen der Seite und gibt es beim Schließen frei', () => {
    const wrapper = mountModal()

    expect(document.body.style.overflow).toBe('hidden')

    wrapper.unmount()

    expect(document.body.style.overflow).toBe('')
  })
})
