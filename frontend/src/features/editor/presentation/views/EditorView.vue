<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import { Editor } from '../../Editor'

const { t } = useI18n()
const host = useTemplateRef<HTMLDivElement>('host')
const renderFailed = shallowRef(false)

let editor: Editor | null = null
let resizeObserver: ResizeObserver | null = null
let disposed = false

onMounted(async () => {
  const element = host.value

  if (!element) {
    return
  }

  const instance = new Editor({ placeholderText: t('editor.mapPlaceholder') })

  try {
    await instance.init(element)
  } catch {
    instance.destroy()
    renderFailed.value = true
    return
  }

  if (disposed) {
    instance.destroy()
    return
  }

  editor = instance
  resizeObserver = new ResizeObserver(([entry]) => {
    if (!entry) {
      return
    }

    editor?.resize(entry.contentRect.width, entry.contentRect.height)
  })
  resizeObserver.observe(element)
})

onBeforeUnmount(() => {
  disposed = true
  resizeObserver?.disconnect()
  resizeObserver = null
  editor?.destroy()
  editor = null
})
</script>

<template>
  <section class="editor-view">
    <header class="editor-view__header">
      <h1 class="editor-view__title">{{ t('editor.title') }}</h1>
      <p class="editor-view__description">{{ t('editor.description') }}</p>
    </header>

    <div class="map-canvas">
      <div
        ref="host"
        class="map-canvas__surface"
        role="img"
        :aria-label="t('editor.mapAreaLabel')"
      />
      <p v-if="renderFailed" class="map-canvas__fallback" role="alert">
        {{ t('editor.canvasError') }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.editor-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: var(--content-max-width);
  padding: var(--space-2xl) var(--space-lg);
}

.editor-view__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.editor-view__title {
  margin: 0;
}

.editor-view__description {
  max-width: 60ch;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-lg);
}

.map-canvas {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-bg-muted);
}

.map-canvas__surface {
  position: absolute;
  inset: 0;
}

.map-canvas__fallback {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: var(--space-lg);
  color: var(--color-text-muted);
  text-align: center;
}

@media (max-width: 480px) {
  .editor-view {
    padding: var(--space-xl) var(--space-md);
  }
}
</style>
