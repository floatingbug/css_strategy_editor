<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import type { Step } from '../../domain/entities/strategy/Step'
import type { Strategy } from '../../domain/entities/strategy/Strategy'
import type { UtilityType } from '../../domain/valueObjects/Utility'
import { Editor, OFFLINE_PLAYER_ID } from '../../canvas/Editor'
import { StrategyController } from '../../interface-adapters/controllers/StrategyController'
import { StrategyApiGateway } from '../../interface-adapters/gateways/StrategyApiGateway'
import { DEFAULT_MAP_ID, getMapDefinition } from '../../maps/definitions'
import { useEditorStore } from '../../store/editorStore'
import StepPropertiesPanel from '../components/StepPropertiesPanel.vue'

const { t } = useI18n()
const route = useRoute()
const editorStore = useEditorStore()
const host = useTemplateRef<HTMLDivElement>('host')
const renderFailed = shallowRef(false)
const loadingStrategy = shallowRef(false)
const strategyErrorKey = shallowRef<string | null>(null)
const unsupportedMapId = shallowRef<string | null>(null)
const noStrategyPlayer = shallowRef(false)
const activeMapId = shallowRef(DEFAULT_MAP_ID)
const loadedStrategy = shallowRef<Strategy | null>(null)
const currentStepId = shallowRef<string | null>(null)
const selectedPlayerId = shallowRef<string | null>(null)
const savingStep = shallowRef(false)
const stepError = shallowRef('')
const stepNotice = shallowRef('')
const savingPlayerColor = shallowRef(false)
const playerColorError = shallowRef('')
const savingPlayerUtilities = shallowRef(false)
const playerUtilityError = shallowRef('')
const strategyGateway = new StrategyApiGateway()
const strategyController = new StrategyController(
  strategyGateway,
  new CreateStrategyEntityUseCase(),
  strategyGateway,
  strategyGateway,
)

const currentStep = computed<Step | null>(() => {
  const strategy = loadedStrategy.value

  if (!strategy || !currentStepId.value) {
    return null
  }

  return strategy.steps.find((step) => step.id === currentStepId.value) ?? null
})

watch(currentStepId, () => {
  selectedPlayerId.value = null
})

function togglePlayerSelection(playerId: string): void {
  selectedPlayerId.value = selectedPlayerId.value === playerId ? null : playerId
  playerColorError.value = ''
  playerUtilityError.value = ''
}

const playerRows = computed(() => {
  const strategy = loadedStrategy.value

  if (!strategy) {
    return []
  }

  return strategy.team.players.map((player) => ({
    id: player.id,
    name: player.name,
    status: editorStore.calloutStatusFor(player.id),
    color: player.color,
    utilities: player.utilities,
  }))
})

const isFirstStep = computed(() => {
  const strategy = loadedStrategy.value
  const step = currentStep.value

  return Boolean(strategy && step && strategy.firstStep?.id === step.id)
})

const botRows = computed(() => {
  const strategy = loadedStrategy.value
  const step = currentStep.value

  if (!strategy || !step) {
    return []
  }

  return step.botPositions.map((entry) => ({
    id: entry.botId,
    name: strategy.bots.find((bot) => bot.id === entry.botId)?.name ?? entry.botId,
    x: entry.position.x,
    y: entry.position.y,
  }))
})

const strategyError = computed(() => {
  if (unsupportedMapId.value) {
    return t('editor.unsupportedMap', { mapId: unsupportedMapId.value })
  }

  return strategyErrorKey.value ? t(strategyErrorKey.value) : ''
})

const showOfflineCallout = computed(
  () => !loadedStrategy.value && !loadingStrategy.value && !strategyError.value,
)

const mapName = computed(() => {
  const mapId = activeMapId.value
  const definition = getMapDefinition(mapId)

  if (!definition) {
    return ''
  }

  const key = `maps.${mapId}`
  const label = t(key)

  return label === key ? definition.name : label
})

let editor: Editor | null = null
let resizeObserver: ResizeObserver | null = null
let disposed = false

function readStrategyId(): string | null {
  const value = route.query.strategyId

  return typeof value === 'string' && value ? value : null
}

async function saveStep(name: string): Promise<void> {
  const strategy = loadedStrategy.value
  const step = currentStep.value

  if (!strategy || !step || savingStep.value) {
    return
  }

  savingStep.value = true
  stepError.value = ''
  stepNotice.value = ''

  const result = await strategyController.updateStep({
    strategyId: strategy.id,
    stepId: step.id,
    name,
    order: step.order,
  })

  savingStep.value = false

  if (disposed) {
    return
  }

  if (!result.strategy) {
    stepError.value = result.errorKey ? t(result.errorKey) : t('strategies.errors.generic')
    return
  }

  loadedStrategy.value = result.strategy
  stepNotice.value = t('editor.stepSaved')
}

async function savePlayerColor(color: string): Promise<void> {
  const strategy = loadedStrategy.value
  const playerId = selectedPlayerId.value

  if (!strategy || !playerId || savingPlayerColor.value) {
    return
  }

  savingPlayerColor.value = true
  playerColorError.value = ''

  const result = await strategyController.updatePlayer({
    strategyId: strategy.id,
    playerId,
    color,
  })

  savingPlayerColor.value = false

  if (disposed) {
    return
  }

  if (!result.strategy) {
    playerColorError.value = result.errorKey ? t(result.errorKey) : t('strategies.errors.generic')
    return
  }

  loadedStrategy.value = result.strategy
  editor?.setPlayerColor(playerId, color)
}

async function togglePlayerUtility(type: UtilityType): Promise<void> {
  const strategy = loadedStrategy.value
  const playerId = selectedPlayerId.value

  if (!strategy || !playerId || savingPlayerUtilities.value) {
    return
  }

  const player = strategy.team.players.find((entry) => entry.id === playerId)

  if (!player) {
    return
  }

  const utilities = player.utilities.includes(type)
    ? player.utilities.filter((entry) => entry !== type)
    : [...player.utilities, type]

  savingPlayerUtilities.value = true
  playerUtilityError.value = ''

  const result = await strategyController.updatePlayer({
    strategyId: strategy.id,
    playerId,
    utilities,
  })

  savingPlayerUtilities.value = false

  if (disposed) {
    return
  }

  if (!result.strategy) {
    playerUtilityError.value = result.errorKey ? t(result.errorKey) : t('strategies.errors.generic')
    return
  }

  loadedStrategy.value = result.strategy
}

onMounted(async () => {
  const element = host.value

  if (!element) {
    return
  }

  const strategyId = readStrategyId()
  let strategy: Strategy | null = null

  if (strategyId) {
    loadingStrategy.value = true

    const result = await strategyController.loadStrategy(strategyId)

    loadingStrategy.value = false

    if (disposed) {
      return
    }

    if (!result.strategy) {
      strategyErrorKey.value = result.errorKey
      return
    }

    strategy = result.strategy
    loadedStrategy.value = strategy
    currentStepId.value = strategy.firstStep?.id ?? null

    if (!getMapDefinition(strategy.mapId)) {
      unsupportedMapId.value = strategy.mapId
      activeMapId.value = strategy.mapId
      return
    }

    activeMapId.value = strategy.mapId
  }

  noStrategyPlayer.value =
    strategy !== null && (strategy.team.players.length === 0 || strategy.steps.length === 0)

  const instance = new Editor({
    strategy: strategy ?? undefined,
    onPlayerPositionChange: editorStore.applyPlayerPositionChange,
    onPlayerSelect: togglePlayerSelection,
  })

  try {
    await instance.init(element)
  } catch {
    instance.destroy()
    renderFailed.value = true
    return
  }

  if (disposed) {
    instance.destroy()
    return
  }

  editor = instance

  resizeObserver = new ResizeObserver(([entry]) => {
    if (!entry) {
      return
    }

    editor?.resize(entry.contentRect.width, entry.contentRect.height)
  })
  resizeObserver.observe(element)
})

onBeforeUnmount(() => {
  disposed = true
  resizeObserver?.disconnect()
  resizeObserver = null
  editor?.destroy()
  editor = null
})
</script>

<template>
  <section class="editor-view">
    <div class="editor-view__workspace">
      <div class="map-canvas">
        <div
          ref="host"
          class="map-canvas__surface"
          role="img"
          :aria-label="t('editor.mapAreaLabel')"
        />
        <p v-if="loadingStrategy" class="map-canvas__fallback" role="status">
          {{ t('editor.loadingStrategy') }}
        </p>
        <p v-else-if="strategyError" class="map-canvas__fallback" role="alert">
          {{ strategyError }}
        </p>
        <p v-if="renderFailed" class="map-canvas__fallback" role="alert">
          {{ t('editor.canvasError') }}
        </p>

        <h1 v-if="mapName && !loadingStrategy && !strategyError" class="editor-view__map-name">
          {{ mapName }}
        </h1>

        <div
          v-if="noStrategyPlayer || showOfflineCallout"
          class="editor-view__status"
          :aria-live="noStrategyPlayer ? 'polite' : undefined"
        >
          <p v-if="noStrategyPlayer" class="editor-view__notice" role="status">
            {{ t('editor.noStrategyPlayer') }}
          </p>
          <p v-if="showOfflineCallout" class="editor-view__callout" data-testid="callout-status">
            {{ editorStore.calloutStatusFor(OFFLINE_PLAYER_ID) }}
          </p>
        </div>
      </div>

      <StepPropertiesPanel
        v-if="currentStep"
        class="editor-view__panel"
        :step="currentStep"
        :player-rows="playerRows"
        :bot-rows="botRows"
        :selected-player-id="selectedPlayerId"
        :is-first-step="isFirstStep"
        :color-saving="savingPlayerColor"
        :color-error="playerColorError"
        :utility-saving="savingPlayerUtilities"
        :utility-error="playerUtilityError"
        :saving="savingStep"
        :error="stepError"
        :notice="stepNotice"
        @save="saveStep"
        @select-player="togglePlayerSelection"
        @select-player-color="savePlayerColor"
        @toggle-player-utility="togglePlayerUtility"
      />
    </div>
  </section>
</template>

<style scoped>
.editor-view {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.editor-view__workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) fit-content(22rem);
  width: 100%;
  height: 100%;
  min-height: 0;
}

.map-canvas {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background-color: var(--color-bg-muted);
}

.editor-view__map-name {
  position: absolute;
  top: var(--space-lg);
  left: var(--space-lg);
  z-index: 1;
  max-width: calc(100% - 2 * var(--space-lg));
  margin: 0;
  padding: var(--space-xs) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-sm);
  font-size: var(--font-size-xl);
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

.editor-view__panel {
  height: 100%;
  min-height: 0;
  overflow-y: auto;
}

.editor-view__status {
  position: absolute;
  bottom: var(--space-lg);
  left: var(--space-lg);
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  max-width: min(26rem, calc(100% - 2 * var(--space-lg)));
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.editor-view__callout,
.editor-view__notice {
  margin: 0;
}

.editor-view__callout {
  font-weight: 600;
}

.editor-view__notice {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

@media (max-width: 900px) {
  .editor-view__workspace {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(0, 1fr) auto;
  }

  .editor-view__panel {
    height: auto;
    max-height: 45dvh;
  }

  .editor-view__map-name {
    top: var(--space-sm);
    left: var(--space-sm);
    max-width: calc(100% - 2 * var(--space-sm));
  }

  .editor-view__status {
    top: calc(var(--space-sm) + 2.75rem);
    bottom: auto;
    left: var(--space-sm);
    max-width: calc(100% - 2 * var(--space-sm));
  }
}
</style>
