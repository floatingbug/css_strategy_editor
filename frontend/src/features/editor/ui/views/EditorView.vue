<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import MapCanvas from '../components/MapCanvas.vue'

const { t } = useI18n()
</script>

<template>
  <section class="editor-view">
    <header class="editor-view__header">
      <h1 class="editor-view__title">{{ t('editor.title') }}</h1>
      <p class="editor-view__description">{{ t('editor.description') }}</p>
    </header>

    <MapCanvas />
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

@media (max-width: 480px) {
  .editor-view {
    padding: var(--space-xl) var(--space-md);
  }
}
</style>
