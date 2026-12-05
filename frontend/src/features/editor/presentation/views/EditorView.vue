<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import { Editor } from '../../Editor'

const { t } = useI18n()
const host = useTemplateRef<HTMLDivElement>('host')
const renderFailed = shallowRef(false)
const hasPlayer = shallowRef(false)
const calloutName = shallowRef<string | null>(null)
const calloutMatchType = shallowRef<'exact' | 'nearest'>('exact')

const calloutStatus = computed(() => {
  if (!hasPlayer.value) {
    return t('editor.noPlayerPlaced')
  }

  if (!calloutName.value) {
    return t('editor.noCalloutDetected')
  }

  return calloutMatchType.value === 'nearest'
    ? t('editor.nearestCalloutDetected', { name: calloutName.value })
    : t('editor.calloutDetected', { name: calloutName.value })
})

let editor: Editor | null = null
let resizeObserver: ResizeObserver | null = null
let disposed = false

onMounted(async () => {
  const element = host.value

  if (!element) {
    return
  }

  const instance = new Editor({
    onPlayerCalloutChange: ({ area, matchType }) => {
      hasPlayer.value = true
      calloutName.value = area?.name ?? null
      calloutMatchType.value = matchType
    },
  })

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

    <p class="editor-view__callout" data-testid="callout-status">{{ calloutStatus }}</p>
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

.map-canvas {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  min-height: 0;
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

.editor-view__callout {
  margin: 0;
  font-weight: 600;
}

@media (max-width: 480px) {
  .editor-view {
    padding: var(--space-xl) var(--space-md);
  }
}
</style>
