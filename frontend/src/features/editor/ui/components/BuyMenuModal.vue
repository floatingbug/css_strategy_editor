<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'

import Button from '@/shared/components/Button.vue'
import Modal from '@/shared/components/Modal.vue'
import type { EquipmentCatalog, EquipmentCategory, EquipmentItem } from '@/shared/api/types'

import type { UtilityType } from '../../domain/valueObjects/Utility'

const props = defineProps<{
  playerName?: string
  budget: number
  ownedUtilities?: readonly UtilityType[]
  catalog: EquipmentCatalog | null
  loading: boolean
  errorKey: string | null
  saving?: boolean
  purchaseError?: string
}>()

const emit = defineEmits<{
  close: []
  reload: []
  purchase: [items: readonly { itemId: string }[]]
}>()

const { t } = useI18n()

const activeCategory = shallowRef<EquipmentCategory['id']>('utilities')
const selectedIds = shallowRef<readonly string[]>([])
const ownedUtilities = computed(() => new Set(props.ownedUtilities ?? []))
const categories = computed<readonly EquipmentCategory[]>(() => props.catalog?.categories ?? [])

const subtitle = computed(() =>
  props.playerName
    ? t('editor.buyMenu.subtitle', { name: props.playerName })
    : t('editor.buyMenu.subtitleGeneric'),
)

const activeItems = computed(
  () => categories.value.find((category) => category.id === activeCategory.value)?.items ?? [],
)

const selectedItems = computed(() =>
  categories.value
    .flatMap((category) => category.items)
    .filter((item) => selectedIds.value.includes(item.id)),
)

const spent = computed(() => selectedItems.value.reduce((sum, item) => sum + item.price, 0))
const remaining = computed(() => props.budget - spent.value)

function formatPrice(price: number): string {
  return `$${price}`
}

function isOwned(item: EquipmentItem): boolean {
  return item.utilityType !== undefined && ownedUtilities.value.has(item.utilityType)
}

function isSelected(item: EquipmentItem): boolean {
  return selectedIds.value.includes(item.id)
}

function isDisabled(item: EquipmentItem): boolean {
  return isOwned(item) || (!isSelected(item) && item.price > remaining.value)
}

function toggleItem(item: EquipmentItem): void {
  if (isDisabled(item)) {
    return
  }

  selectedIds.value = isSelected(item)
    ? selectedIds.value.filter((id) => id !== item.id)
    : [...selectedIds.value, item.id]
}

function close(): void {
  emit('close')
}

function reload(): void {
  emit('reload')
}

function finish(): void {
  if (props.saving) {
    return
  }

  if (selectedIds.value.length === 0) {
    close()
    return
  }

  emit(
    'purchase',
    selectedIds.value.map((itemId) => ({ itemId })),
  )
}
</script>

<template>
  <Modal :title="t('editor.buyMenu.title')" @close="close">
    <div class="buy-menu">
      <p class="buy-menu__subtitle">{{ subtitle }}</p>

      <dl class="buy-menu__summary">
        <div class="buy-menu__summary-row">
          <dt>{{ t('editor.buyMenu.budget') }}</dt>
          <dd>{{ formatPrice(props.budget) }}</dd>
        </div>
        <div class="buy-menu__summary-row">
          <dt>{{ t('editor.buyMenu.spent') }}</dt>
          <dd data-testid="buy-menu-spent">{{ formatPrice(spent) }}</dd>
        </div>
        <div class="buy-menu__summary-row buy-menu__summary-row--strong">
          <dt>{{ t('editor.buyMenu.remaining') }}</dt>
          <dd data-testid="buy-menu-remaining">{{ formatPrice(remaining) }}</dd>
        </div>
      </dl>

      <p v-if="loading" class="buy-menu__state" role="status">
        {{ t('editor.buyMenu.loading') }}
      </p>

      <div v-else-if="errorKey" class="buy-menu__state buy-menu__state--error" role="alert">
        <p class="buy-menu__state-title">{{ t('editor.buyMenu.loadError') }}</p>
        <p class="buy-menu__state-detail">{{ t(errorKey) }}</p>
        <Button
          :label="t('editor.buyMenu.retry')"
          severity="secondary"
          data-testid="buy-menu-retry"
          @click="reload"
        />
      </div>

      <template v-else>
        <div
          class="buy-menu__categories"
          role="group"
          :aria-label="t('editor.buyMenu.categoriesLabel')"
        >
          <button
            v-for="category in categories"
            :key="category.id"
            type="button"
            class="buy-menu__category"
            :class="{ 'buy-menu__category--active': category.id === activeCategory }"
            :aria-pressed="category.id === activeCategory"
            :data-testid="`buy-menu-category-${category.id}`"
            @click="activeCategory = category.id"
          >
            {{ t(`editor.buyMenu.categories.${category.id}`) }}
          </button>
        </div>

        <ul class="buy-menu__items">
          <li v-for="item in activeItems" :key="item.id">
            <button
              type="button"
              class="buy-menu__item"
              :class="{
                'buy-menu__item--selected': isSelected(item),
                'buy-menu__item--owned': isOwned(item),
              }"
              :aria-pressed="isSelected(item)"
              :disabled="isDisabled(item)"
              :data-testid="`buy-menu-item-${item.id}`"
              @click="toggleItem(item)"
            >
              <span class="buy-menu__item-name">
                {{ t(`editor.buyMenu.items.${item.id}`) }}
              </span>
              <span class="buy-menu__item-price">
                {{ isOwned(item) ? t('editor.buyMenu.owned') : formatPrice(item.price) }}
              </span>
            </button>
          </li>
        </ul>
      </template>

      <div v-if="purchaseError" class="buy-menu__state buy-menu__state--error" role="alert">
        <p class="buy-menu__state-title">{{ t('editor.buyMenu.purchaseError') }}</p>
        <p class="buy-menu__state-detail">{{ purchaseError }}</p>
      </div>

      <div class="buy-menu__footer">
        <p class="buy-menu__hint">{{ t('editor.buyMenu.hint') }}</p>
        <div class="buy-menu__actions">
          <Button
            :label="t('editor.buyMenu.cancel')"
            severity="secondary"
            :disabled="saving"
            @click="close"
          />
          <Button
            :label="saving ? t('editor.buyMenu.saving') : t('editor.buyMenu.done')"
            data-testid="buy-menu-done"
            :disabled="saving"
            @click="finish"
          />
        </div>
      </div>
    </div>
  </Modal>
</template>

<style scoped>
.buy-menu {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.buy-menu__subtitle {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.buy-menu__summary {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm) var(--space-xl);
  margin: 0;
  padding: var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-muted);
}

.buy-menu__summary-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.buy-menu__summary-row dt {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
}

.buy-menu__summary-row dd {
  margin: 0;
  font-weight: var(--font-weight-semibold);
}

.buy-menu__summary-row--strong dd {
  color: var(--color-primary);
}

.buy-menu__state {
  margin: 0;
  color: var(--color-text-muted);
}

.buy-menu__state--error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-muted);
}

.buy-menu__state-title {
  margin: 0;
  color: var(--color-danger);
  font-weight: var(--font-weight-semibold);
}

.buy-menu__state-detail {
  margin: 0;
  font-size: var(--font-size-sm);
}

.buy-menu__categories {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.buy-menu__category {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface);
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard);
}

.buy-menu__category:hover {
  background-color: var(--color-bg-muted);
}

.buy-menu__category:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.buy-menu__category--active,
.buy-menu__category--active:hover {
  border-color: var(--color-primary);
  background-color: var(--color-bg-muted);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.buy-menu__items {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
  gap: var(--space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.buy-menu__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  width: 100%;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard);
}

.buy-menu__item:hover:not(:disabled) {
  border-color: var(--color-border-strong);
  background-color: var(--color-bg-muted);
}

.buy-menu__item:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.buy-menu__item:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.buy-menu__item--selected,
.buy-menu__item--selected:hover:not(:disabled) {
  border-color: var(--color-primary);
  background-color: var(--color-bg-muted);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.buy-menu__item--owned {
  border-style: dashed;
}

.buy-menu__item-name {
  font-weight: var(--font-weight-medium);
}

.buy-menu__item-price {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.buy-menu__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding-top: var(--space-md);
  border-top: 1px solid var(--color-border);
}

.buy-menu__hint {
  max-width: 24rem;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.buy-menu__actions {
  display: flex;
  gap: var(--space-sm);
  margin-left: auto;
}
</style>
