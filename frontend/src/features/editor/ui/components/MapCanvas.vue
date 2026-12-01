<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import { useMapCanvas } from '../composables/useMapCanvas'

const { t } = useI18n()
const host = useTemplateRef<HTMLDivElement>('host')
const { renderFailed } = useMapCanvas({
  host,
  placeholderText: () => t('editor.mapPlaceholder'),
})
</script>

<template>
  <div class="map-canvas">
    <div ref="host" class="map-canvas__surface" role="img" :aria-label="t('editor.mapAreaLabel')" />
    <p v-if="renderFailed" class="map-canvas__fallback" role="alert">
      {{ t('editor.canvasError') }}
    </p>
  </div>
</template>

<style scoped>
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
</style>
