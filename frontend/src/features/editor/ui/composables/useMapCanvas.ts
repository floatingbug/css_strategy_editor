import { onBeforeUnmount, onMounted, readonly, shallowRef } from 'vue'
import type { Ref } from 'vue'

import { createMapRenderer } from '../../rendering/mapRenderer'
import type { MapRenderer } from '../../rendering/mapRenderer'

export interface UseMapCanvasOptions {
  host: Readonly<Ref<HTMLElement | null>>
  placeholderText: () => string
}

/**
 * Verbindet den Vue-Lebenszyklus mit dem PixiJS-Renderer: startet ihn beim
 * Mounten, hält ihn bei Größenänderungen aktuell und räumt ihn beim Unmounten auf.
 */
export function useMapCanvas({ host, placeholderText }: UseMapCanvasOptions) {
  const renderFailed = shallowRef(false)

  let renderer: MapRenderer | null = null
  let resizeObserver: ResizeObserver | null = null
  let disposed = false

  onMounted(async () => {
    const element = host.value

    if (!element) {
      return
    }

    try {
      const created = await createMapRenderer({ host: element, placeholderText: placeholderText() })

      if (disposed) {
        created.destroy()
        return
      }

      renderer = created
      resizeObserver = new ResizeObserver(([entry]) => {
        if (!entry) {
          return
        }

        renderer?.resize(entry.contentRect.width, entry.contentRect.height)
      })
      resizeObserver.observe(element)
    } catch {
      renderFailed.value = true
    }
  })

  onBeforeUnmount(() => {
    disposed = true
    resizeObserver?.disconnect()
    resizeObserver = null
    renderer?.destroy()
    renderer = null
  })

  return { renderFailed: readonly(renderFailed) }
}
