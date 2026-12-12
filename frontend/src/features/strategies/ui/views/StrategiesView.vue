<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { Button } from '@/shared/components'

import { useStrategyStore } from '../../store/strategyStore'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useStrategyStore()
const confirmingDeleteId = shallowRef<string | null>(null)

const MAP_LABELS: Record<string, string> = {
  de_mirage: 'Mirage',
  de_dust2: 'Dust II',
  de_inferno: 'Inferno',
}

const errorMessage = computed(() => (store.errorKey ? t(store.errorKey) : ''))
const noticeMessage = computed(() => {
  if (route.query.created === '1') {
    return t('strategies.notices.created')
  }

  return store.noticeKey ? t(store.noticeKey) : ''
})

onMounted(() => {
  void store.loadStrategies()
})

function mapLabel(mapId: string): string {
  return MAP_LABELS[mapId] ?? mapId
}

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function onCreate(): void {
  void router.push({ name: 'strategy-create' })
}

function onOpen(strategyId: string): void {
  void router.push({
    name: 'editor',
    query: { strategyId },
  })
}

function onDelete(strategyId: string): void {
  if (confirmingDeleteId.value !== strategyId) {
    confirmingDeleteId.value = strategyId
    return
  }

  confirmingDeleteId.value = null
  void store.deleteStrategy(strategyId)
}
</script>

<template>
  <section class="strategies-view">
    <header class="strategies-header">
      <div>
        <h1>{{ t('strategies.title') }}</h1>
        <p class="muted">{{ t('strategies.subtitle') }}</p>
      </div>

      <Button :label="t('strategies.create')" data-testid="create-strategy" @click="onCreate" />
    </header>

    <p v-if="errorMessage" class="feedback feedback--error" role="alert">{{ errorMessage }}</p>
    <p v-if="noticeMessage" class="feedback feedback--notice" role="status">
      {{ noticeMessage }}
    </p>

    <p v-if="store.loading" class="muted">{{ t('strategies.loading') }}</p>
    <p v-else-if="store.strategies.length === 0" class="muted">
      {{ t('strategies.empty') }}
    </p>

    <ul v-else class="strategy-list">
      <li
        v-for="strategy in store.strategies"
        :key="strategy.id"
        class="strategy-card"
        data-testid="strategy-item"
      >
        <div class="strategy-card__body">
          <h2>{{ strategy.name }}</h2>
          <p class="strategy-card__meta">
            {{ t('strategies.map') }}: {{ mapLabel(strategy.mapId) }} ·
            {{ t('strategies.updatedAt', { date: formatDate(strategy.updatedAt) }) }} ·
            {{ t('strategies.version', { version: strategy.version }) }}
          </p>
        </div>

        <div class="strategy-card__actions">
          <Button
            :label="t('strategies.open')"
            data-testid="open-strategy"
            @click="onOpen(strategy.id)"
          />
          <Button
            severity="danger"
            :label="
              confirmingDeleteId === strategy.id
                ? t('strategies.deleteConfirm')
                : t('strategies.delete')
            "
            :disabled="store.saving"
            data-testid="delete-strategy"
            @click="onDelete(strategy.id)"
          />
          <Button
            v-if="confirmingDeleteId === strategy.id"
            severity="secondary"
            :label="t('strategies.cancel')"
            @click="confirmingDeleteId = null"
          />
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.strategies-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: var(--content-max-width);
  padding: var(--space-xl) var(--space-lg);
}

.strategies-header {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
}

.strategies-header > div {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.strategies-header h1 {
  margin: 0;
}

.muted {
  margin: 0;
  color: var(--color-text-muted);
}

.feedback {
  margin: 0;
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
}

.feedback--error {
  border: 1px solid var(--color-danger);
  color: var(--color-danger);
}

.feedback--notice {
  border: 1px solid var(--color-border);
  background-color: var(--color-bg-muted);
}

.strategy-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.strategy-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
}

.strategy-card__body {
  min-width: 0;
}

.strategy-card__body h2 {
  margin: 0 0 var(--space-2xs);
  font-size: var(--font-size-lg);
}

.strategy-card__meta {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.strategy-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
  flex-shrink: 0;
}

@media (max-width: 720px) {
  .strategies-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .strategy-card {
    flex-direction: column;
    align-items: stretch;
  }
}

@media (max-width: 480px) {
  .strategies-view {
    padding: var(--space-lg) var(--space-md);
  }
}
</style>
