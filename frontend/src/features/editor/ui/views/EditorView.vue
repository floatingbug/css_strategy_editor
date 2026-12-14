<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { Button, Input, Modal } from '@/shared/components'
import type { EquipmentCatalog, StrategyPurchaseItem } from '@/shared/api/types'

import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import type { BotPositionChange } from '../../application/models/BotPositionChange'
import { FilterEquipmentCatalogBySideUseCase } from '../../application/useCases/FilterEquipmentCatalogBySideUseCase'
import { SummarizePlayerPurchasesUseCase } from '../../application/useCases/SummarizePlayerPurchasesUseCase'
import type { PlayerPositionChange } from '../../application/models/PlayerPositionChange'
import type { PlayerState } from '../../domain/entities/strategy/PlayerState'
import type { Bot } from '../../domain/entities/strategy/Bot'
import type { Step } from '../../domain/entities/strategy/Step'
import type { Strategy } from '../../domain/entities/strategy/Strategy'
import { Editor, OFFLINE_PLAYER_ID } from '../../canvas/Editor'
import { StrategyController } from '../../interface-adapters/controllers/StrategyController'
import { StrategyApiGateway } from '../../interface-adapters/gateways/StrategyApiGateway'
import { DEFAULT_MAP_ID, getMapDefinition } from '../../maps/definitions'
import { useEditorStore } from '../../store/editorStore'
import { Position } from '../../domain/valueObjects/Position'
import { PlayerPosition } from '../../domain/valueObjects/PlayerPosition'
import { BotPosition } from '../../domain/valueObjects/BotPosition'
import BuyMenuModal from '../components/BuyMenuModal.vue'
import StepNavigation from '../components/StepNavigation.vue'
import StepPropertiesPanel from '../components/StepPropertiesPanel.vue'

type StepOperation = 'create' | 'duplicate' | 'delete' | 'rename'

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
const selectedPlayerId = shallowRef<string | null>(null)
const savingStep = shallowRef(false)
const stepOperation = shallowRef<StepOperation | null>(null)
const stepError = shallowRef('')
const stepNotice = shallowRef('')
const stepNavigationError = shallowRef('')
const stepNavigationNotice = shallowRef('')
const renameTarget = shallowRef<Step | null>(null)
const renameName = shallowRef('')
const renameError = shallowRef('')
const deleteTarget = shallowRef<Step | null>(null)
const deleteError = shallowRef('')
const savingPlayerColor = shallowRef(false)
const playerColorError = shallowRef('')
const botError = shallowRef('')
const botNotice = shallowRef('')
const botBusy = shallowRef(false)
const botDialog = shallowRef<{
  readonly mode: 'create' | 'rename'
  readonly botId?: string
} | null>(null)
const botName = shallowRef('')
const botNameError = shallowRef('')
const deletingBot = shallowRef<Bot | null>(null)
const buyMenuOpen = shallowRef(false)
const buying = shallowRef(false)
const buyMenuError = shallowRef('')
const equipmentCatalog = shallowRef<EquipmentCatalog | null>(null)
const equipmentCatalogLoading = shallowRef(false)
const equipmentCatalogErrorKey = shallowRef<string | null>(null)
const strategyGateway = new StrategyApiGateway()
const strategyController = new StrategyController(
  strategyGateway,
  new CreateStrategyEntityUseCase(),
  strategyGateway,
  strategyGateway,
  strategyGateway,
  strategyGateway,
  strategyGateway,
  strategyGateway,
)
const purchaseSummarizer = new SummarizePlayerPurchasesUseCase()
const catalogFilter = new FilterEquipmentCatalogBySideUseCase()

const currentStep = computed<Step | null>(() => editorStore.selectedStep)
const stepBusy = computed(() => savingStep.value || stepOperation.value !== null)
const stepNavigationBusy = computed(() => stepBusy.value || loadingStrategy.value)

watch(
  () => editorStore.selectedStepId,
  () => {
    selectedPlayerId.value = null
    buyMenuOpen.value = false
    buyMenuError.value = ''
    botError.value = ''
    botNotice.value = ''
  },
)

function togglePlayerSelection(playerId: string): void {
  selectedPlayerId.value = selectedPlayerId.value === playerId ? null : playerId
  playerColorError.value = ''

  if (!selectedPlayerId.value) {
    buyMenuOpen.value = false
  }
}

/**
 * Hält die Positionen im geladenen Strategie-Stand aktuell. So zeigt ein
 * erneuter Step-Wechsel nicht die zuletzt per HTTP geladenen, veralteten
 * Positionen an.
 */
function handlePlayerPositionChange(change: PlayerPositionChange): void {
  editorStore.applyPlayerPositionChange(change)

  const step = currentStep.value

  if (!step) {
    return
  }

  const entry = step.playerPositions.find((position) => position.playerId === change.playerId)

  if (entry) {
    entry.position = change.position
    return
  }

  step.playerPositions.push(new PlayerPosition(change.playerId, change.position))
}

/**
 * Hält die Bot-Positionen im geladenen Strategie-Stand aktuell, damit ein
 * erneuter Step-Wechsel keine veralteten Positionen zeigt.
 */
function handleBotPositionChange(change: BotPositionChange): void {
  editorStore.applyBotPositionChange(change)

  const step = currentStep.value

  if (!step) {
    return
  }

  const entry = step.botPositions.find((position) => position.botId === change.botId)

  if (entry) {
    entry.position = change.position
    return
  }

  step.botPositions.push(new BotPosition(change.botId, change.position))
}

function openCreateBot(): void {
  botError.value = ''
  botNotice.value = ''
  botNameError.value = ''
  botName.value = `Bot ${(loadedStrategy.value?.bots.length ?? 0) + 1}`
  botDialog.value = { mode: 'create' }
}

function openRenameBot(botId: string): void {
  const bot = loadedStrategy.value?.bots.find((entry) => entry.id === botId)

  if (!bot) {
    return
  }

  botError.value = ''
  botNotice.value = ''
  botNameError.value = ''
  botName.value = bot.name
  botDialog.value = { mode: 'rename', botId }
}

function closeBotDialog(): void {
  if (botBusy.value) {
    return
  }

  botDialog.value = null
  botError.value = ''
}

async function submitBotDialog(): Promise<void> {
  const strategy = loadedStrategy.value
  const dialog = botDialog.value
  const name = botName.value.trim()

  if (!strategy || !dialog || botBusy.value) {
    return
  }

  if (!name) {
    botNameError.value = t('editor.bots.nameRequired')
    return
  }

  const step = currentStep.value

  botNameError.value = ''
  botError.value = ''
  botBusy.value = true

  const result =
    dialog.mode === 'create'
      ? await strategyController.createBot({ strategyId: strategy.id, name })
      : await strategyController.updateBot({
          strategyId: strategy.id,
          botId: dialog.botId ?? '',
          name,
        })

  botBusy.value = false

  if (disposed) {
    return
  }

  if (!result.strategy) {
    botError.value = errorMessage(result.errorKey)
    return
  }

  botDialog.value = null
  applyStrategy(result.strategy, step?.id ?? null)
  botNotice.value = dialog.mode === 'create' ? t('editor.bots.created') : t('editor.bots.renamed')
}

function openDeleteBot(botId: string): void {
  const bot = loadedStrategy.value?.bots.find((entry) => entry.id === botId)

  if (!bot) {
    return
  }

  botError.value = ''
  botNotice.value = ''
  deletingBot.value = bot
}

function closeDeleteBot(): void {
  if (botBusy.value) {
    return
  }

  deletingBot.value = null
  botError.value = ''
}

async function confirmDeleteBot(): Promise<void> {
  const strategy = loadedStrategy.value
  const bot = deletingBot.value

  if (!strategy || !bot || botBusy.value) {
    return
  }

  const step = currentStep.value

  botBusy.value = true
  botError.value = ''

  const result = await strategyController.deleteBot({ strategyId: strategy.id, botId: bot.id })

  botBusy.value = false

  if (disposed) {
    return
  }

  if (!result.strategy) {
    botError.value = errorMessage(result.errorKey)
    return
  }

  deletingBot.value = null
  applyStrategy(result.strategy, step?.id ?? null)
  botNotice.value = t('editor.bots.deleted')
}

const trimmedBotName = computed(() => botName.value.trim())
const botDialogTitle = computed(() =>
  botDialog.value?.mode === 'rename' ? t('editor.bots.renameTitle') : t('editor.bots.add'),
)

async function loadEquipmentCatalog(force = false): Promise<void> {
  if (equipmentCatalogLoading.value || (equipmentCatalog.value && !force)) {
    return
  }

  equipmentCatalogLoading.value = true
  equipmentCatalogErrorKey.value = null

  const result = await strategyController.loadEquipmentCatalog()

  equipmentCatalogLoading.value = false
  equipmentCatalogErrorKey.value = result.errorKey

  if (result.catalog) {
    equipmentCatalog.value = result.catalog
  }
}

async function openBuyMenu(): Promise<void> {
  if (!selectedPlayerId.value) {
    return
  }

  buyMenuOpen.value = true
  buyMenuError.value = ''

  await loadEquipmentCatalog()
}

async function purchaseEquipment(items: readonly StrategyPurchaseItem[]): Promise<void> {
  const strategy = loadedStrategy.value
  const step = currentStep.value
  const playerId = selectedPlayerId.value

  if (!strategy || !step || !playerId || buying.value) {
    return
  }

  buying.value = true
  buyMenuError.value = ''

  const result = await strategyController.purchaseEquipment({
    strategyId: strategy.id,
    stepId: step.id,
    playerId,
    items,
  })

  buying.value = false

  if (disposed) {
    return
  }

  if (!result.strategy) {
    buyMenuError.value = errorMessage(result.errorKey)
    return
  }

  applyStrategy(result.strategy, step.id)
  closeBuyMenu()
  stepError.value = ''
  stepNotice.value = t('editor.buyMenu.purchased')
}

function retryEquipmentCatalog(): void {
  void loadEquipmentCatalog(true)
}

function closeBuyMenu(): void {
  buyMenuOpen.value = false
  buyMenuError.value = ''
}

const selectedPlayer = computed(
  () =>
    loadedStrategy.value?.team.players.find((player) => player.id === selectedPlayerId.value) ??
    null,
)

/**
 * Schritt, in dem die Actions des aktuellen Schritts sichtbar werden: Er hält
 * den Zustand nach dem aktuellen Schritt.
 */
const nextStep = computed<Step | null>(() => {
  const index = editorStore.selectedIndex

  return index === -1 ? null : (editorStore.steps[index + 1] ?? null)
})

/**
 * Zustand, gegen den das Kaufmenü rechnet: Käufe verändern den Folgeschritt,
 * daher ist dessen Spielerzustand das Ergebnis der bisherigen Kauf-Actions.
 * Ohne Folgeschritt dient der aktuelle Schritt als Ausgangszustand.
 */
const buyMenuState = computed<PlayerState | null>(() => {
  const playerId = selectedPlayerId.value

  if (!playerId) {
    return null
  }

  return (
    nextStep.value?.playerStates.find((state) => state.playerId === playerId) ??
    currentStep.value?.playerStates.find((state) => state.playerId === playerId) ??
    null
  )
})

const buyMenuBudget = computed(
  () => buyMenuState.value?.money ?? equipmentCatalog.value?.startingMoney ?? 0,
)

/**
 * Katalog für das Kaufmenü: nur Items, die die Team-Seite kaufen darf.
 */
const buyMenuCatalog = computed(() => {
  const catalog = equipmentCatalog.value
  const side = loadedStrategy.value?.team.side

  if (!catalog || !side) {
    return catalog
  }

  return catalogFilter.execute(catalog, side)
})

const playerRows = computed(() => {
  const strategy = loadedStrategy.value
  const step = currentStep.value

  if (!strategy) {
    return []
  }

  return strategy.team.players.map((player) => {
    const state = step?.playerStates.find((entry) => entry.playerId === player.id) ?? null

    return {
      id: player.id,
      name: player.name,
      status: editorStore.calloutStatusFor(player.id),
      color: player.color,
      state,
      purchases: purchaseSummarizer.execute({
        actions: step?.actions ?? [],
        playerId: player.id,
        currentState: state,
        nextState:
          nextStep.value?.playerStates.find((entry) => entry.playerId === player.id) ?? null,
      }),
    }
  })
})

const isFirstStep = computed(() => {
  const strategy = loadedStrategy.value
  const step = currentStep.value

  return Boolean(strategy && step && strategy.firstStep?.id === step.id)
})

/**
 * Das Kaufmenü gibt es nur im ersten Schritt: Dort findet der Kauf statt,
 * Käufe verändern den Zustand des Folgeschritts. Fehlt der Folgeschritt noch,
 * legt ihn der Kaufendpunkt beim Kauf selbst an.
 */
const canBuyEquipment = computed(() => isFirstStep.value)

const botRows = computed(() => {
  const strategy = loadedStrategy.value

  if (!strategy) {
    return []
  }

  return strategy.bots.map((bot) => ({
    id: bot.id,
    name: bot.name,
    status: editorStore.botCalloutStatusFor(bot.id),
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
let refreshToken = 0

function readStrategyId(): string | null {
  const value = route.query.strategyId

  return typeof value === 'string' && value ? value : null
}

function errorMessage(errorKey: string | null): string {
  return errorKey ? t(errorKey) : t('strategies.errors.generic')
}

function showStepToEditor(): void {
  editorStore.resetCallouts()
  editor?.setStep(editorStore.selectedStep)
}

/**
 * Übernimmt einen frischen Strategie-Stand. Ältere oder gleiche Versionen
 * werden ignoriert, damit eine verspätete Antwort keine neuere Auswahl
 * überschreibt.
 */
function applyStrategy(strategy: Strategy, preferredStepId?: string | null): boolean {
  const current = loadedStrategy.value

  if (current && strategy.version < current.version) {
    return false
  }

  loadedStrategy.value = strategy
  editorStore.setSteps(strategy.steps)

  if (preferredStepId) {
    editorStore.selectStep(preferredStepId)
  }

  showStepToEditor()

  return true
}

function selectStep(stepId: string): void {
  if (stepBusy.value) {
    return
  }

  editorStore.selectStep(stepId)
  stepNavigationError.value = ''
  stepNavigationNotice.value = ''
  showStepToEditor()
}

function selectPrevious(): void {
  const index = editorStore.selectedIndex
  const previous = editorStore.steps[index - 1]

  if (index > 0 && previous) {
    selectStep(previous.id)
  }
}

function selectNext(): void {
  const index = editorStore.selectedIndex
  const next = editorStore.steps[index + 1]

  if (index >= 0 && next) {
    selectStep(next.id)
  }
}

async function refreshStrategy(strategyId: string): Promise<void> {
  const token = ++refreshToken
  const result = await strategyController.loadStrategy(strategyId)

  if (disposed || token !== refreshToken) {
    return
  }

  if (!result.strategy) {
    stepNavigationError.value = errorMessage(result.errorKey)
    return
  }

  if (applyStrategy(result.strategy)) {
    stepNavigationError.value = ''
  }
}

async function updateStepName({
  step,
  name,
  startingMoney,
  source,
}: {
  step: Step
  name: string
  startingMoney?: number
  source: 'panel' | 'navigation'
}): Promise<void> {
  const strategy = loadedStrategy.value

  if (!strategy || stepBusy.value) {
    return
  }

  if (source === 'panel') {
    savingStep.value = true
    stepError.value = ''
    stepNotice.value = ''
  } else {
    stepOperation.value = 'rename'
    stepNavigationError.value = ''
    stepNavigationNotice.value = ''
  }

  const result = await strategyController.updateStep({
    strategyId: strategy.id,
    stepId: step.id,
    name,
    order: step.order,
    startingMoney,
  })

  savingStep.value = false
  stepOperation.value = null

  if (disposed) {
    return
  }

  if (!result.strategy) {
    const message = errorMessage(result.errorKey)

    if (source === 'panel') {
      stepError.value = message
    } else {
      stepNavigationError.value = message
      renameError.value = message
    }

    return
  }

  applyStrategy(result.strategy, source === 'panel' ? step.id : undefined)

  if (source === 'panel') {
    stepNotice.value = t('editor.stepSaved')
  } else {
    renameTarget.value = null
    stepNavigationNotice.value = t('editor.stepNavigation.renamed')
  }
}

async function saveStep(payload: { name: string; startingMoney: number | null }): Promise<void> {
  const step = currentStep.value

  if (!step) {
    return
  }

  await updateStepName({
    step,
    name: payload.name,
    startingMoney: payload.startingMoney ?? undefined,
    source: 'panel',
  })
}

async function createStep(): Promise<void> {
  const strategy = loadedStrategy.value

  if (!strategy || stepBusy.value) {
    return
  }

  const knownIds = new Set(strategy.steps.map((step) => step.id))

  stepOperation.value = 'create'
  stepNavigationError.value = ''
  stepNavigationNotice.value = ''

  const result = await strategyController.createStep({ strategyId: strategy.id })

  stepOperation.value = null

  if (disposed) {
    return
  }

  if (!result.strategy) {
    stepNavigationError.value = errorMessage(result.errorKey)
    return
  }

  const added = result.strategy.steps.find((step) => !knownIds.has(step.id)) ?? null
  const applied = applyStrategy(result.strategy, added?.id)

  if (!applied && added) {
    editorStore.selectStep(added.id)
    showStepToEditor()
  }

  stepNavigationNotice.value = t('editor.stepNavigation.created')
}

async function duplicateStep(step: Step): Promise<void> {
  const strategy = loadedStrategy.value

  if (!strategy || stepBusy.value) {
    return
  }

  const knownIds = new Set(strategy.steps.map((entry) => entry.id))

  stepOperation.value = 'duplicate'
  stepNavigationError.value = ''
  stepNavigationNotice.value = ''

  const result = await strategyController.duplicateStep({
    strategyId: strategy.id,
    stepId: step.id,
  })

  stepOperation.value = null

  if (disposed) {
    return
  }

  if (!result.strategy) {
    stepNavigationError.value = errorMessage(result.errorKey)
    return
  }

  const added = result.strategy.steps.find((entry) => !knownIds.has(entry.id)) ?? null
  const applied = applyStrategy(result.strategy, added?.id)

  if (!applied && added) {
    editorStore.selectStep(added.id)
    showStepToEditor()
  }

  stepNavigationNotice.value = t('editor.stepNavigation.duplicated')
}

async function confirmDeleteStep(): Promise<void> {
  const strategy = loadedStrategy.value
  const step = deleteTarget.value

  if (!strategy || !step || stepBusy.value) {
    return
  }

  stepOperation.value = 'delete'
  stepNavigationError.value = ''
  stepNavigationNotice.value = ''
  deleteError.value = ''

  const result = await strategyController.deleteStep({
    strategyId: strategy.id,
    stepId: step.id,
  })

  stepOperation.value = null

  if (disposed) {
    return
  }

  if (!result.strategy) {
    deleteError.value = errorMessage(result.errorKey)
    return
  }

  deleteTarget.value = null

  applyStrategy(result.strategy)
  stepNavigationNotice.value = t('editor.stepNavigation.deleted')
}

function openRenameDialog(step: Step): void {
  renameTarget.value = step
  renameName.value = step.name
  renameError.value = ''
  stepNavigationError.value = ''
}

function closeRenameDialog(): void {
  renameTarget.value = null
  renameName.value = ''
  renameError.value = ''
}

async function submitRename(): Promise<void> {
  const step = renameTarget.value
  const name = renameName.value.trim()

  if (!step) {
    return
  }

  if (!name) {
    renameError.value = t('editor.stepNameRequired')
    return
  }

  renameError.value = ''
  await updateStepName({ step, name, source: 'navigation' })
}

function openDeleteDialog(step: Step): void {
  deleteTarget.value = step
  deleteError.value = ''
  stepNavigationError.value = ''
}

function closeDeleteDialog(): void {
  deleteTarget.value = null
  deleteError.value = ''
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
    applyStrategy(strategy)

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
    onPlayerPositionChange: handlePlayerPositionChange,
    onBotPositionChange: handleBotPositionChange,
    onPlayerSelect: togglePlayerSelection,
    onStrategyUpdated: (updatedStrategyId) => {
      void refreshStrategy(updatedStrategyId)
    },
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

  const selected = editorStore.selectedStep

  if (selected && selected.id !== strategy?.firstStep?.id) {
    showStepToEditor()
  }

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
      <div class="editor-view__main">
        <StepNavigation
          class="editor-view__steps"
          :steps="editorStore.steps"
          :selected-step-id="editorStore.selectedStepId"
          :busy="stepNavigationBusy"
          :error="stepNavigationError"
          :notice="stepNavigationNotice"
          @select="selectStep"
          @previous="selectPrevious"
          @next="selectNext"
          @add="createStep"
          @rename="openRenameDialog"
          @duplicate="duplicateStep"
          @delete="openDeleteDialog"
        />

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
      </div>

      <StepPropertiesPanel
        v-if="currentStep"
        class="editor-view__panel"
        :step="currentStep"
        :player-rows="playerRows"
        :bot-rows="botRows"
        :bot-error="botError"
        :bot-notice="botNotice"
        :bot-busy="botBusy"
        :selected-player-id="selectedPlayerId"
        :can-buy-equipment="canBuyEquipment"
        :can-edit-starting-money="isFirstStep"
        :color-saving="savingPlayerColor"
        :color-error="playerColorError"
        :saving="savingStep"
        :error="stepError"
        :notice="stepNotice"
        @save="saveStep"
        @select-player="togglePlayerSelection"
        @select-player-color="savePlayerColor"
        @open-buy-menu="openBuyMenu"
        @add-bot="openCreateBot"
        @rename-bot="openRenameBot"
        @delete-bot="openDeleteBot"
      />
    </div>

    <BuyMenuModal
      v-if="buyMenuOpen"
      :player-name="selectedPlayer?.name"
      :budget="buyMenuBudget"
      :catalog="buyMenuCatalog"
      :loading="equipmentCatalogLoading"
      :error-key="equipmentCatalogErrorKey"
      :saving="buying"
      :purchase-error="buyMenuError"
      :owned-utilities="
        buyMenuState?.utilities
          .filter((utility) => utility.amount > 0)
          .map((entry) => entry.type) ?? []
      "
      @close="closeBuyMenu"
      @reload="retryEquipmentCatalog"
      @purchase="purchaseEquipment"
    />

    <Modal
      v-if="renameTarget"
      :title="t('editor.stepNavigation.renameTitle')"
      @close="closeRenameDialog"
    >
      <form class="step-dialog" @submit.prevent="submitRename">
        <Input
          id="rename-step-name"
          :label="t('editor.stepName')"
          :model-value="renameName"
          :error="renameError"
          :disabled="stepBusy"
          required
          @update:model-value="renameName = $event"
        />
        <div class="step-dialog__actions">
          <Button
            :label="t('editor.stepNavigation.cancel')"
            severity="secondary"
            :disabled="stepBusy"
            @click="closeRenameDialog"
          />
          <Button
            type="submit"
            :label="stepBusy ? t('editor.stepNavigation.saving') : t('editor.stepNavigation.save')"
            :disabled="stepBusy || !renameName.trim()"
          />
        </div>
      </form>
    </Modal>

    <Modal
      v-if="deleteTarget"
      :title="t('editor.stepNavigation.deleteTitle')"
      @close="closeDeleteDialog"
    >
      <p class="step-dialog__confirmation">
        {{ t('editor.stepNavigation.deleteConfirm', { name: deleteTarget.name }) }}
      </p>
      <p v-if="deleteError" class="step-dialog__error" role="alert">{{ deleteError }}</p>
      <div class="step-dialog__actions">
        <Button
          :label="t('editor.stepNavigation.cancel')"
          severity="secondary"
          :disabled="stepBusy"
          @click="closeDeleteDialog"
        />
        <Button
          :label="
            stepBusy ? t('editor.stepNavigation.deleting') : t('editor.stepNavigation.delete')
          "
          severity="danger"
          :disabled="stepBusy"
          data-testid="confirm-delete-step"
          @click="confirmDeleteStep"
        />
      </div>
    </Modal>
    <Modal v-if="botDialog" :title="botDialogTitle" @close="closeBotDialog">
      <form class="step-dialog" @submit.prevent="submitBotDialog">
        <Input
          id="bot-name"
          :label="t('editor.bots.name')"
          :model-value="botName"
          :error="botNameError"
          :disabled="botBusy"
          required
          @update:model-value="botName = $event"
        />
        <p v-if="botError" class="step-dialog__error" role="alert">{{ botError }}</p>
        <div class="step-dialog__actions">
          <Button
            :label="t('editor.stepNavigation.cancel')"
            severity="secondary"
            :disabled="botBusy"
            @click="closeBotDialog"
          />
          <Button
            type="submit"
            :label="botBusy ? t('editor.stepNavigation.saving') : t('editor.stepNavigation.save')"
            :disabled="botBusy || !trimmedBotName"
            data-testid="confirm-bot-dialog"
          />
        </div>
      </form>
    </Modal>

    <Modal v-if="deletingBot" :title="t('editor.bots.deleteTitle')" @close="closeDeleteBot">
      <p class="step-dialog__confirmation">
        {{ t('editor.bots.deleteConfirm', { name: deletingBot.name }) }}
      </p>
      <p v-if="botError" class="step-dialog__error" role="alert">{{ botError }}</p>
      <div class="step-dialog__actions">
        <Button
          :label="t('editor.stepNavigation.cancel')"
          severity="secondary"
          :disabled="botBusy"
          @click="closeDeleteBot"
        />
        <Button
          :label="botBusy ? t('editor.stepNavigation.deleting') : t('editor.stepNavigation.delete')"
          severity="danger"
          :disabled="botBusy"
          data-testid="confirm-delete-bot"
          @click="confirmDeleteBot"
        />
      </div>
    </Modal>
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

.editor-view__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.editor-view__steps {
  flex: 0 0 auto;
}

.map-canvas {
  position: relative;
  flex: 1 1 auto;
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

.step-dialog {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.step-dialog__confirmation {
  margin: 0;
  line-height: var(--line-height-relaxed);
}

.step-dialog__error {
  margin: 0;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.step-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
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
