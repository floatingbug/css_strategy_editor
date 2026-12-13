<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import Button from '@/shared/components/Button.vue'

import type { Step } from '../../domain/entities/strategy/Step'
import StepItem from './StepItem.vue'

const props = defineProps<{
  steps: readonly Step[]
  selectedStepId: string | null
  busy?: boolean
  error?: string
  notice?: string
}>()

const emit = defineEmits<{
  select: [stepId: string]
  previous: []
  next: []
  add: []
  rename: [step: Step]
  duplicate: [step: Step]
  delete: [step: Step]
}>()

const { t } = useI18n()
const scroller = useTemplateRef<HTMLDivElement>('scroller')

const selectedIndex = computed(() =>
  props.steps.findIndex((step) => step.id === props.selectedStepId),
)
const positionLabel = computed(
  () => `${selectedIndex.value === -1 ? 0 : selectedIndex.value + 1} / ${props.steps.length}`,
)
const canGoPrevious = computed(() => selectedIndex.value > 0 && !props.busy)
const canGoNext = computed(
  () => selectedIndex.value !== -1 && selectedIndex.value < props.steps.length - 1 && !props.busy,
)
const canDelete = computed(() => props.steps.length > 1)

function scrollSelectedIntoView(): void {
  const element = scroller.value?.querySelector<HTMLElement>('[aria-current="step"]')

  if (element && typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

watch(
  () => props.selectedStepId,
  async () => {
    await nextTick()
    scrollSelectedIntoView()
  },
  { immediate: true },
)
</script>

<template>
  <nav class="step-navigation" :aria-label="t('editor.stepNavigation.title')">
    <div class="step-navigation__toolbar">
      <div ref="scroller" class="step-navigation__scroller">
        <ol v-if="steps.length" class="step-navigation__list">
          <StepItem
            v-for="(step, index) in steps"
            :key="step.id"
            :step="step"
            :index="index"
            :active="step.id === selectedStepId"
            :can-delete="canDelete"
            :disabled="busy"
            @select="emit('select', step.id)"
            @rename="emit('rename', step)"
            @duplicate="emit('duplicate', step)"
            @delete="emit('delete', step)"
          />
        </ol>
        <p v-else class="step-navigation__empty">{{ t('editor.stepNavigation.empty') }}</p>

        <Button
          class="step-navigation__add"
          :label="t('editor.stepNavigation.add')"
          severity="secondary"
          :disabled="busy"
          data-testid="add-step"
          @click="emit('add')"
        />
      </div>
    </div>

    <div class="step-navigation__controls">
      <Button
        :label="t('editor.stepNavigation.previous')"
        severity="secondary"
        :disabled="!canGoPrevious"
        data-testid="previous-step"
        @click="emit('previous')"
      />
      <span class="step-navigation__position" data-testid="step-position">
        {{ positionLabel }}
      </span>
      <Button
        :label="t('editor.stepNavigation.next')"
        severity="secondary"
        :disabled="!canGoNext"
        data-testid="next-step"
        @click="emit('next')"
      />
    </div>

    <p v-if="busy" class="step-navigation__message" role="status">
      {{ t('editor.stepNavigation.busy') }}
    </p>
    <p v-if="error" class="step-navigation__message step-navigation__message--error" role="alert">
      {{ error }}
    </p>
    <p v-if="notice" class="step-navigation__message" role="status">{{ notice }}</p>
  </nav>
</template>

<style scoped>
.step-navigation {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border-bottom: 1px solid var(--color-border);
  background-color: var(--color-surface);
}

.step-navigation__scroller {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
  overflow-x: auto;
  padding-bottom: var(--space-2xs);
  scrollbar-width: thin;
}

.step-navigation__list {
  display: flex;
  flex: 0 0 auto;
  gap: var(--space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-navigation__add {
  flex: 0 0 auto;
}

.step-navigation__empty {
  flex: 1 0 auto;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.step-navigation__controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.step-navigation__position {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.step-navigation__message {
  margin: 0;
  font-size: var(--font-size-sm);
}

.step-navigation__message--error {
  color: var(--color-danger);
}

@media (max-width: 600px) {
  .step-navigation {
    padding: var(--space-xs) var(--space-sm);
  }

  .step-navigation__controls {
    gap: var(--space-sm);
  }
}
</style>
