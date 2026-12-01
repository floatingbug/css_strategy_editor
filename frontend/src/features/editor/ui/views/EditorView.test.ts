import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import i18n from '@/app/i18n'
import EditorView from './EditorView.vue'

vi.mock('../components/MapCanvas.vue', () => ({
  default: { name: 'MapCanvas', template: '<div class="map-canvas-stub" />' },
}))

describe('EditorView', () => {
  it('zeigt Überschrift, Beschreibung und Kartenfläche', () => {
    const wrapper = mount(EditorView, {
      global: { plugins: [i18n] },
    })

    expect(wrapper.get('h1').text()).toBe(i18n.global.t('editor.title'))
    expect(wrapper.text()).toContain(i18n.global.t('editor.description'))
    expect(wrapper.find('.map-canvas-stub').exists()).toBe(true)
  })
})
