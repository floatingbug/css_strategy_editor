<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import Button from '@/shared/components/Button.vue'
import Input from '@/shared/components/Input.vue'

import type { PlayerPurchaseSummary, PurchasedItem } from '../../application/models/PlayerPurchase'
import type { PlayerState } from '../../domain/entities/strategy/PlayerState'
import type { Step } from '../../domain/entities/strategy/Step'
import type { UtilityType } from '../../domain/valueObjects/Utility'
import { PLAYER_COLORS } from '../items/playerColors'

interface PlayerPositionRow {
  readonly id: string
  readonly name: string
  readonly status: string
  readonly color: string
  readonly state: PlayerState | null
  readonly purchases?: PlayerPurchaseSummary | null
}

interface BotPositionRow {
  readonly id: string
  readonly name: string
  readonly status: string
}

const props = defineProps<{
  step: Step
  playerRows: readonly PlayerPositionRow[]
  botRows: readonly BotPositionRow[]
  botError?: string
  botNotice?: string
  botBusy?: boolean
  selectedPlayerId?: string | null
  canBuyEquipment?: boolean
  canEditStartingMoney?: boolean
  colorSaving?: boolean
  colorError?: string
  saving?: boolean
  error?: string
  notice?: string
}>()

const emit = defineEmits<{
  save: [payload: { name: string; startingMoney: number | null }]
  selectPlayer: [playerId: string]
  selectPlayerColor: [color: string]
  openBuyMenu: []
  addBot: []
  renameBot: [botId: string]
  deleteBot: [botId: string]
}>()

const { t } = useI18n()

const name = shallowRef(props.step.name)
const selectedPlayer = computed(
  () => props.playerRows.find((player) => player.id === props.selectedPlayerId) ?? null,
)
const selectedState = computed(() => selectedPlayer.value?.state ?? null)
const selectedPurchases = computed(() => selectedPlayer.value?.purchases ?? null)

function formatMoney(money: number): string {
  return `$${money}`
}

function utilityLabel(type: UtilityType): string {
  return t(`editor.utilityTypes.${type}`)
}

function purchaseLabel(item: PurchasedItem): string {
  switch (item.kind) {
    case 'utility':
      return t(`editor.utilityTypes.${item.id}`)

    case 'weapon':
      return t(`editor.buyMenu.items.${item.id}`)

    case 'armor':
      return t('editor.armor')

    case 'helmet':
      return t('editor.helmet')

    case 'defuseKit':
      return t('editor.defuseKit')
  }
}

const MAX_STARTING_MONEY = 16000

const startingMoneyFromStep = computed(() => props.step.playerStates[0]?.money ?? 0)
const startingMoney = shallowRef(String(startingMoneyFromStep.value))

watch(
  () => [props.step.id, props.step.name, startingMoneyFromStep.value] as const,
  () => {
    name.value = props.step.name
    startingMoney.value = String(startingMoneyFromStep.value)
  },
)

const trimmedName = computed(() => name.value.trim())
const trimmedStartingMoney = computed(() => startingMoney.value.trim())

const nameError = computed(() => (trimmedName.value ? '' : t('editor.stepNameRequired')))
const startingMoneyError = computed(() => {
  if (!props.canEditStartingMoney) {
    return ''
  }

  if (!/^\d+$/.test(trimmedStartingMoney.value)) {
    return t('editor.startingMoneyInvalid')
  }

  return Number(trimmedStartingMoney.value) <= MAX_STARTING_MONEY
    ? ''
    : t('editor.startingMoneyInvalid')
})

const canSave = computed(() => !props.saving && !nameError.value && !startingMoneyError.value)

const startingMoneyChanged = computed(
  () =>
    props.canEditStartingMoney &&
    !startingMoneyError.value &&
    Number(trimmedStartingMoney.value) !== startingMoneyFromStep.value,
)

function save(): void {
  if (!canSave.value) {
    return
  }

  emit('save', {
    name: trimmedName.value,
    startingMoney: startingMoneyChanged.value ? Number(trimmedStartingMoney.value) : null,
  })
}
</script>

<template>
  <aside class="step-panel" :aria-label="t('editor.stepPropertiesTitle')">
    <h2 class="step-panel__title">{{ t('editor.stepPropertiesTitle') }}</h2>

    <form class="step-panel__form" @submit.prevent="save">
      <Input
        id="step-name"
        :label="t('editor.stepName')"
        :model-value="name"
        :error="nameError"
        :disabled="saving"
        required
        @update:model-value="name = $event"
      />
      <Input
        v-if="canEditStartingMoney"
        id="step-starting-money"
        type="number"
        :label="t('editor.startingMoney')"
        :hint="t('editor.startingMoneyHint')"
        :model-value="startingMoney"
        :error="startingMoneyError"
        :disabled="saving"
        required
        @update:model-value="startingMoney = $event"
      />
      <p v-if="error" class="step-panel__message step-panel__message--error" role="alert">
        {{ error }}
      </p>
      <p v-if="notice" class="step-panel__message" role="status">{{ notice }}</p>
      <Button
        type="submit"
        :label="saving ? t('editor.savingStep') : t('editor.saveStep')"
        :disabled="!canSave"
      />
    </form>

    <section class="step-panel__section">
      <h3 class="step-panel__subtitle">{{ t('editor.playerPositions') }}</h3>
      <ul class="step-panel__list">
        <li v-for="player in playerRows" :key="player.id" class="step-panel__list-item">
          <button
            type="button"
            class="step-panel__player"
            :aria-expanded="player.id === selectedPlayerId"
            :aria-controls="`player-properties-${player.id}`"
            :data-testid="`callout-status-${player.id}`"
            @click="emit('selectPlayer', player.id)"
          >
            <span
              class="step-panel__player-dot"
              :style="{ backgroundColor: player.color }"
              aria-hidden="true"
            />
            <span class="step-panel__player-text">
              <span class="step-panel__row-name">{{ player.name }}</span>
              <span class="step-panel__row-value">{{ player.status }}</span>
            </span>
          </button>

          <div
            v-if="player.id === selectedPlayerId"
            :id="`player-properties-${player.id}`"
            class="step-panel__player-detail"
            role="group"
            :aria-label="t('editor.playerPropertiesTitle')"
            data-testid="player-properties"
          >
            <h4 class="step-panel__detail-title">{{ t('editor.playerPropertiesTitle') }}</h4>

            <p class="step-panel__label">{{ t('editor.playerColor') }}</p>
            <div class="step-panel__colors" role="group" :aria-label="t('editor.playerColor')">
              <button
                v-for="color in PLAYER_COLORS"
                :key="color.id"
                type="button"
                class="step-panel__color"
                :class="{ 'step-panel__color--selected': color.value === selectedPlayer?.color }"
                :style="{ backgroundColor: color.value }"
                :aria-label="t(`editor.playerColors.${color.id}`)"
                :aria-pressed="color.value === selectedPlayer?.color"
                :disabled="colorSaving"
                @click="emit('selectPlayerColor', color.value)"
              />
            </div>
            <p
              v-if="colorError"
              class="step-panel__message step-panel__message--error"
              role="alert"
            >
              {{ colorError }}
            </p>

            <div class="step-panel__state" data-testid="player-state">
              <h4 class="step-panel__detail-title" data-testid="player-state-title">
                {{ t('editor.playerStateTitle') }}
              </h4>
              <dl class="step-panel__state-grid">
                <div class="step-panel__state-row">
                  <dt>{{ t('editor.health') }}</dt>
                  <dd data-testid="player-state-health">{{ selectedState?.health ?? '–' }}</dd>
                </div>
                <div class="step-panel__state-row">
                  <dt>{{ t('editor.armor') }}</dt>
                  <dd data-testid="player-state-armor">{{ selectedState?.armor ?? '–' }}</dd>
                </div>
                <div class="step-panel__state-row">
                  <dt>{{ t('editor.money') }}</dt>
                  <dd data-testid="player-state-money">
                    {{ selectedState ? formatMoney(selectedState.money) : '–' }}
                  </dd>
                </div>
                <div class="step-panel__state-row">
                  <dt>{{ t('editor.helmet') }}</dt>
                  <dd>{{ selectedState?.helmet ? t('editor.yes') : t('editor.no') }}</dd>
                </div>
                <div class="step-panel__state-row">
                  <dt>{{ t('editor.defuseKit') }}</dt>
                  <dd>{{ selectedState?.defuseKit ? t('editor.yes') : t('editor.no') }}</dd>
                </div>
              </dl>

              <p class="step-panel__label">{{ t('editor.weapons') }}</p>
              <ul v-if="selectedState?.weapons.length" class="step-panel__state-list">
                <li v-for="weapon in selectedState.weapons" :key="weapon.weaponId">
                  <span>{{ t(`editor.buyMenu.items.${weapon.weaponId}`) }}</span>
                  <span class="step-panel__row-value">
                    {{
                      t('editor.ammoValue', {
                        magazine: weapon.ammoInMagazine,
                        reserve: weapon.ammoInReserve,
                      })
                    }}
                  </span>
                </li>
              </ul>
              <p v-else class="step-panel__empty">{{ t('editor.noWeapons') }}</p>

              <p class="step-panel__label">{{ t('editor.playerUtilities') }}</p>
              <ul v-if="selectedState?.utilities.length" class="step-panel__state-list">
                <li v-for="utility in selectedState.utilities" :key="utility.type">
                  <span>{{ utilityLabel(utility.type) }}</span>
                  <span class="step-panel__row-value">×{{ utility.amount }}</span>
                </li>
              </ul>
              <p v-else class="step-panel__empty">{{ t('editor.noUtilities') }}</p>

              <template v-if="selectedPurchases?.items.length">
                <p class="step-panel__label">{{ t('editor.purchasesTitle') }}</p>
                <ul class="step-panel__state-list" data-testid="player-purchases">
                  <li
                    v-for="(item, index) in selectedPurchases.items"
                    :key="`${item.kind}-${index}`"
                  >
                    <span>{{ purchaseLabel(item) }}</span>
                    <span class="step-panel__row-value">×{{ item.amount }}</span>
                  </li>
                </ul>
                <p
                  v-if="selectedPurchases.spent !== null"
                  class="step-panel__row-value"
                  data-testid="player-purchases-spent"
                >
                  {{ t('editor.purchasesSpent', { money: formatMoney(selectedPurchases.spent) }) }}
                </p>
              </template>

              <Button
                v-if="canBuyEquipment"
                :label="t('editor.buyUtilities')"
                severity="secondary"
                data-testid="open-buy-menu"
                @click="emit('openBuyMenu')"
              />
            </div>
          </div>
        </li>
      </ul>
    </section>

    <section class="step-panel__section">
      <div class="step-panel__section-header">
        <h3 class="step-panel__subtitle">{{ t('editor.botPositions') }}</h3>
        <Button
          :label="botBusy ? t('editor.bots.adding') : t('editor.bots.add')"
          severity="secondary"
          :disabled="botBusy"
          data-testid="add-bot"
          @click="emit('addBot')"
        />
      </div>
      <p v-if="botError" class="step-panel__message step-panel__message--error" role="alert">
        {{ botError }}
      </p>
      <p v-if="botNotice" class="step-panel__message" role="status">{{ botNotice }}</p>
      <p v-if="botRows.length === 0" class="step-panel__empty">{{ t('editor.bots.empty') }}</p>
      <ul v-else class="step-panel__list">
        <li
          v-for="bot in botRows"
          :key="bot.id"
          class="step-panel__row step-panel__row--bot"
          :data-testid="`bot-position-${bot.id}`"
        >
          <span class="step-panel__row-name">{{ bot.name }}</span>
          <span class="step-panel__row-value" :data-testid="`bot-callout-${bot.id}`">
            {{ bot.status }}
          </span>
          <span class="step-panel__row-actions">
            <Button
              :label="t('editor.bots.rename')"
              severity="secondary"
              :disabled="botBusy"
              :data-testid="`rename-bot-${bot.id}`"
              @click="emit('renameBot', bot.id)"
            />
            <Button
              :label="t('editor.bots.delete')"
              severity="danger"
              :disabled="botBusy"
              :data-testid="`delete-bot-${bot.id}`"
              @click="emit('deleteBot', bot.id)"
            />
          </span>
        </li>
      </ul>
    </section>
  </aside>
</template>

<style scoped>
.step-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  padding: var(--space-lg);
  border-left: 1px solid var(--color-border);
  background-color: var(--color-surface);
}

.step-panel__title,
.step-panel__subtitle {
  margin: 0;
  font-weight: var(--font-weight-semibold);
}

.step-panel__title {
  font-size: var(--font-size-lg);
}

.step-panel__subtitle {
  font-size: var(--font-size-base);
}

.step-panel__form,
.step-panel__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-top: var(--space-lg);
  border-top: 1px solid var(--color-border);
}

.step-panel__section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.step-panel__row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin-top: var(--space-2xs);
}

.step-panel__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-panel__row {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  padding: var(--space-xs) 0;
  border-bottom: 1px solid var(--color-border);
}

.step-panel__row:last-child {
  border-bottom: 0;
}

.step-panel__list-item:last-child .step-panel__row {
  border-bottom: 0;
}

.step-panel__player {
  display: flex;
  align-items: center;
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
    border-color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.step-panel__player:hover {
  border-color: var(--color-border-strong);
  background-color: var(--color-bg-muted);
}

.step-panel__player:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.step-panel__player[aria-expanded='true'],
.step-panel__player[aria-expanded='true']:hover {
  border-color: var(--color-primary);
  border-bottom-right-radius: 0;
  border-bottom-left-radius: 0;
  background-color: var(--color-bg-muted);
}

.step-panel__player-dot {
  flex: 0 0 auto;
  width: 0.75rem;
  height: 0.75rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-full);
}

.step-panel__player-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  min-width: 0;
}

.step-panel__player-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-top: -1px;
  padding: var(--space-md);
  border: 1px solid var(--color-primary);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
  background-color: var(--color-bg-muted);
}

.step-panel__detail-title {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
}

.step-panel__colors {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.step-panel__color {
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 2px solid var(--color-border);
  border-radius: var(--radius-full);
  cursor: pointer;
  transition:
    transform var(--duration-fast) var(--ease-standard),
    box-shadow var(--duration-fast) var(--ease-standard);
}

.step-panel__color:hover:not(:disabled) {
  transform: scale(1.08);
}

.step-panel__color:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.step-panel__color:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.step-panel__color--selected {
  border-color: var(--color-text);
  box-shadow:
    0 0 0 2px var(--color-surface),
    0 0 0 4px var(--color-primary);
}

.step-panel__state {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border);
}

.step-panel__label {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
}

.step-panel__state-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-xs) var(--space-md);
  margin: 0;
}

.step-panel__state-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
}

.step-panel__state-row dt {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.step-panel__state-row dd {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.step-panel__state-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-panel__state-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-sm);
  font-size: var(--font-size-sm);
}

.step-panel__row-name {
  font-weight: var(--font-weight-semibold);
}

.step-panel__row-value {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.step-panel__empty,
.step-panel__message {
  margin: 0;
  font-size: var(--font-size-sm);
}

.step-panel__empty {
  color: var(--color-text-muted);
}

.step-panel__message--error {
  color: var(--color-danger);
}

@media (max-width: 900px) {
  .step-panel {
    border-left: 0;
    border-top: 1px solid var(--color-border);
  }
}
</style>
