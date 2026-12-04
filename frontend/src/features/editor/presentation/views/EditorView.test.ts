import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import i18n from '@/app/i18n'

const editorMock = vi.hoisted(() => {
  const init = vi.fn()
  const resize = vi.fn()
  const destroy = vi.fn()

  class Editor {
    static instances: Editor[] = []

    readonly options: { placeholderText: string }
    readonly init = init
    readonly resize = resize
    readonly destroy = destroy

    constructor(options: { placeholderText: string }) {
      this.options = options
      Editor.instances.push(this)
    }
  }

  return { Editor, init, resize, destroy }
})

vi.mock('../../Editor', () => ({ Editor: editorMock.Editor }))

import EditorView from './EditorView.vue'

class ResizeObserverStub {
  static instances: ResizeObserverStub[] = []

  readonly observe = vi.fn()
  readonly unobserve = vi.fn()
  readonly disconnect = vi.fn()
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    ResizeObserverStub.instances.push(this)
  }

  trigger(width: number, height: number): void {
    this.callback(
      [{ contentRect: { width, height } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    )
  }
}

function mountView() {
  return mount(EditorView, {
    global: { plugins: [i18n] },
  })
}

describe('EditorView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    editorMock.Editor.instances = []
    ResizeObserverStub.instances = []
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('initialisiert den Editor mit dem Karten-Element', async () => {
    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.get('h1').text()).toBe(i18n.global.t('editor.title'))
    expect(wrapper.text()).toContain(i18n.global.t('editor.description'))
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      i18n.global.t('editor.mapAreaLabel'),
    )
    expect(editorMock.Editor.instances[0]?.options).toEqual({
      placeholderText: i18n.global.t('editor.mapPlaceholder'),
    })
    expect(editorMock.init).toHaveBeenCalledTimes(1)
    expect(editorMock.init).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    wrapper.unmount()
  })

  it('leitet Größenänderungen an den Editor weiter', async () => {
    const wrapper = mountView()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    expect(observer).toBeDefined()
    expect(observer!.observe).toHaveBeenCalledWith(wrapper.get('.map-canvas__surface').element)

    observer!.trigger(800, 450)

    expect(editorMock.resize).toHaveBeenCalledWith(800, 450)

    wrapper.unmount()
  })

  it('räumt Editor und Observer beim Unmounten auf', async () => {
    const wrapper = mountView()

    await flushPromises()

    const observer = ResizeObserverStub.instances[0]

    wrapper.unmount()

    expect(editorMock.destroy).toHaveBeenCalledTimes(1)
    expect(observer!.disconnect).toHaveBeenCalledTimes(1)
  })

  it('zeigt einen Hinweis, wenn Pixi nicht initialisiert werden kann', async () => {
    editorMock.init.mockRejectedValueOnce(new Error('WebGL not available'))

    const wrapper = mountView()

    await flushPromises()

    expect(wrapper.find('.map-canvas__fallback').exists()).toBe(true)
    expect(wrapper.text()).toContain(i18n.global.t('editor.canvasError'))
    expect(editorMock.destroy).toHaveBeenCalledTimes(1)
    expect(ResizeObserverStub.instances).toHaveLength(0)

    wrapper.unmount()
  })

  it('räumt einen Editor auf, der erst nach dem Unmounten fertig wird', async () => {
    let resolveInit: () => void = () => {}

    editorMock.init.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveInit = resolve
      }),
    )

    const wrapper = mountView()

    wrapper.unmount()
    resolveInit()
    await flushPromises()

    expect(editorMock.destroy).toHaveBeenCalledTimes(1)
    expect(ResizeObserverStub.instances).toHaveLength(0)
  })
})
