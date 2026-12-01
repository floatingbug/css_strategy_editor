<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/components'

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <section class="home-view">
    <h1 class="home-view__title">{{ t('home.title') }}</h1>
    <p class="home-view__description">{{ t('home.description') }}</p>
    <Button
      class="home-view__cta"
      :label="t('home.openEditor')"
      @click="router.push({ name: 'editor' })"
    />
  </section>
</template>

<style scoped>
.home-view {
  width: 100%;
  max-width: var(--content-max-width);
  padding: var(--space-2xl) var(--space-lg);
}

.home-view__title {
  margin-bottom: var(--space-sm);
}

.home-view__description {
  max-width: 60ch;
  margin-bottom: var(--space-lg);
  color: var(--color-text-muted);
  font-size: var(--font-size-lg);
}

@media (max-width: 480px) {
  .home-view {
    padding: var(--space-xl) var(--space-md);
  }
}
</style>
