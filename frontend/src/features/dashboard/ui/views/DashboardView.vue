<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/components'
import { useAuthStore } from '@/features/auth/store/authStore'

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()

function goToEditor(): void {
  void router.push({ name: 'editor' })
}

function goToTeams(): void {
  void router.push({ name: 'teams' })
}
</script>

<template>
  <section class="dashboard-view">
    <header class="dashboard-header">
      <p class="eyebrow">{{ t('dashboard.eyebrow') }}</p>
      <h1>{{ t('dashboard.title', { name: authStore.user?.name ?? '' }) }}</h1>
      <p class="muted">{{ t('dashboard.description') }}</p>
    </header>

    <div class="action-grid">
      <article class="action-card">
        <h2>{{ t('dashboard.editor.title') }}</h2>
        <p class="muted">{{ t('dashboard.editor.description') }}</p>
        <Button :label="t('dashboard.editor.action')" @click="goToEditor" />
      </article>

      <article class="action-card">
        <h2>{{ t('dashboard.teams.title') }}</h2>
        <p class="muted">{{ t('dashboard.teams.description') }}</p>
        <Button :label="t('dashboard.teams.action')" @click="goToTeams" />
      </article>
    </div>
  </section>
</template>

<style scoped>
.dashboard-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
  width: 100%;
  max-width: var(--content-max-width);
  padding: var(--space-xl) var(--space-lg);
}

.dashboard-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  max-width: 720px;
}

.eyebrow {
  margin: 0;
  color: var(--color-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
}

h1 {
  margin: 0;
  font-size: var(--font-size-3xl);
  line-height: var(--line-height-tight);
}

.muted {
  margin: 0;
  color: var(--color-text-muted);
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--space-md);
}

.action-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
}

.action-card h2 {
  margin: 0;
  font-size: var(--font-size-lg);
}

.action-card :deep(.button) {
  align-self: flex-start;
  margin-top: auto;
}

@media (max-width: 480px) {
  .dashboard-view {
    padding: var(--space-lg) var(--space-md);
  }
}
</style>
