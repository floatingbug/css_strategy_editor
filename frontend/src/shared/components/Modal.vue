<script setup lang="ts">
import { onBeforeUnmount, onMounted, useId, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  title: string
}>()

const emit = defineEmits<{
  close: []
}>()

const { t } = useI18n()
const titleId = useId()
const dialog = useTemplateRef<HTMLDivElement>('dialog')
let previousOverflow = ''
let previousFocus: HTMLElement | null = null

function close(): void {
  emit('close')
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

function onOverlayClick(event: MouseEvent): void {
  if (event.target === event.currentTarget) {
    close()
  }
}

onMounted(() => {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', onKeydown)
  dialog.value?.focus()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = previousOverflow
  previousFocus?.focus()
})
</script>

<template>
  <Teleport to="body">
    <div class="modal" data-testid="modal-overlay" @click="onOverlayClick">
      <div
        ref="dialog"
        class="modal__dialog"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
      >
        <header class="modal__header">
          <h2 :id="titleId" class="modal__title">{{ props.title }}</h2>
          <button type="button" class="modal__close" :aria-label="t('modal.close')" @click="close">
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div class="modal__body">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: var(--space-lg);
  background-color: rgb(0 0 0 / 50%);
  overflow-y: auto;
}

.modal__dialog {
  display: flex;
  flex-direction: column;
  width: min(100%, 42rem);
  max-height: calc(100dvh - 2 * var(--space-lg));
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-lg);
}

.modal__dialog:focus {
  outline: none;
}

.modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-lg);
  border-bottom: 1px solid var(--color-border);
}

.modal__title {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
}

.modal__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background-color: var(--color-surface);
  color: inherit;
  font-size: var(--font-size-xl);
  line-height: 1;
  cursor: pointer;
}

.modal__close:hover {
  background-color: var(--color-bg-muted);
}

.modal__close:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.modal__body {
  min-height: 0;
  padding: var(--space-lg);
  overflow-y: auto;
}

@media (max-width: 600px) {
  .modal {
    padding: var(--space-sm);
  }

  .modal__dialog {
    max-height: calc(100dvh - 2 * var(--space-sm));
  }
}
</style>
