<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import type { CSSProperties } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Step } from '../../domain/entities/strategy/Step'

const props = defineProps<{
  step: Step
  index: number
  active: boolean
  canDelete: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  select: []
  rename: []
  duplicate: []
  delete: []
}>()

const { t } = useI18n()
const menuOpen = shallowRef(false)
const menuStyle = shallowRef<CSSProperties>({})
const menu = useTemplateRef<HTMLDivElement>('menu')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')

function positionMenu(): void {
  const rect = trigger.value?.getBoundingClientRect()

  if (!rect) {
    return
  }

  menuStyle.value = {
    position: 'fixed',
    top: `${rect.bottom + 4}px`,
    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - 192))}px`,
  }
}

function toggleMenu(): void {
  if (props.disabled) {
    return
  }

  if (!menuOpen.value) {
    positionMenu()
  }

  menuOpen.value = !menuOpen.value
}

function closeMenu(): void {
  menuOpen.value = false
}

function run(action: 'rename' | 'duplicate' | 'delete'): void {
  closeMenu()

  if (action === 'rename') {
    emit('rename')
  } else if (action === 'duplicate') {
    emit('duplicate')
  } else {
    emit('delete')
  }
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!menuOpen.value) {
    return
  }

  const element = menu.value
  const target = event.target

  if (!(target instanceof Node)) {
    return
  }

  if (element?.contains(target) || trigger.value?.contains(target)) {
    return
  }

  closeMenu()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    closeMenu()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <li
    class="step-item"
    :class="{ 'step-item--active': active, 'step-item--disabled': disabled }"
    :data-testid="`step-item-${step.id}`"
  >
    <button
      type="button"
      class="step-item__select"
      :aria-current="active ? 'step' : undefined"
      :disabled="disabled"
      @click="emit('select')"
    >
      <span class="step-item__number" aria-hidden="true">{{ index + 1 }}</span>
      <span class="step-item__name">{{ step.name }}</span>
      <span v-if="active" class="step-item__active-mark" aria-hidden="true">✓</span>
    </button>

    <div class="step-item__menu">
      <button
        ref="trigger"
        type="button"
        class="step-item__menu-trigger"
        :aria-label="t('editor.stepNavigation.actionsFor', { name: step.name })"
        :aria-expanded="menuOpen"
        aria-haspopup="menu"
        :disabled="disabled"
        @click.stop="toggleMenu"
      >
        <span aria-hidden="true">…</span>
      </button>

      <Teleport to="body">
        <ul
          v-if="menuOpen"
          ref="menu"
          class="step-item__menu-list"
          :style="menuStyle"
          role="menu"
          :aria-label="t('editor.stepNavigation.menuLabel')"
        >
          <li role="none">
            <button
              type="button"
              class="step-item__menu-item"
              role="menuitem"
              @click="run('rename')"
            >
              {{ t('editor.stepNavigation.rename') }}
            </button>
          </li>
          <li role="none">
            <button
              type="button"
              class="step-item__menu-item"
              role="menuitem"
              @click="run('duplicate')"
            >
              {{ t('editor.stepNavigation.duplicate') }}
            </button>
          </li>
          <li role="none">
            <button
              type="button"
              class="step-item__menu-item step-item__menu-item--danger"
              role="menuitem"
              :disabled="!canDelete"
              :title="canDelete ? undefined : t('editor.stepNavigation.deleteLastHint')"
              @click="run('delete')"
            >
              {{ t('editor.stepNavigation.delete') }}
            </button>
          </li>
        </ul>
      </Teleport>
    </div>
  </li>
</template>

<style scoped>
.step-item {
  position: relative;
  display: flex;
  flex: 0 0 auto;
  align-items: stretch;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  transition:
    border-color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.step-item:hover,
.step-item--active {
  border-color: var(--color-primary);
}

.step-item--active {
  background-color: var(--color-bg-muted);
}

.step-item--disabled {
  opacity: 0.65;
}

.step-item__select {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border: 0;
  border-radius: var(--radius-md) 0 0 var(--radius-md);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.step-item__select:hover:not(:disabled) {
  background-color: var(--color-bg-muted);
}

.step-item__select:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.step-item__select:disabled {
  cursor: not-allowed;
}

.step-item__number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.75rem;
  height: 1.75rem;
  border-radius: var(--radius-full);
  background-color: var(--color-bg-muted);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.step-item--active .step-item__number {
  background-color: var(--color-primary);
  color: var(--color-primary-contrast);
}

.step-item__name {
  max-width: 12rem;
  overflow: hidden;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.step-item__active-mark {
  color: var(--color-primary);
  font-weight: var(--font-weight-bold);
}

.step-item__menu {
  position: relative;
  display: flex;
}

.step-item__menu-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  border: 0;
  border-left: 1px solid var(--color-border);
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
  background: transparent;
  color: inherit;
  font-size: var(--font-size-lg);
  cursor: pointer;
}

.step-item__menu-trigger:hover:not(:disabled) {
  background-color: var(--color-bg-muted);
}

.step-item__menu-trigger:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.step-item__menu-trigger:disabled {
  cursor: not-allowed;
}

.step-item__menu-list {
  z-index: var(--z-dropdown, 20);
  display: flex;
  flex-direction: column;
  min-width: 10rem;
  margin: 0;
  padding: var(--space-2xs);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-md);
  list-style: none;
}

.step-item__menu-item {
  width: 100%;
  padding: var(--space-xs) var(--space-sm);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: var(--font-size-sm);
  text-align: left;
  cursor: pointer;
}

.step-item__menu-item:hover:not(:disabled) {
  background-color: var(--color-bg-muted);
}

.step-item__menu-item:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.step-item__menu-item:disabled {
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.step-item__menu-item--danger {
  color: var(--color-danger);
}
</style>
