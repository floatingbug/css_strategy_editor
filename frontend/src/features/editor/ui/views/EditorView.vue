<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import type { PlayerMoveContext } from '../../application/models/PlayerMoveContext'
import { CreateStrategyEntityUseCase } from '../../application/useCases/CreateStrategyEntityUseCase'
import type { Strategy } from '../../domain/entities/strategy/Strategy'
import type { Position } from '../../domain/valueObjects/Position'
import { Editor } from '../../canvas/Editor'
import { StrategyController } from '../../interface-adapters/controllers/StrategyController'
import { StrategyApiGateway } from '../../interface-adapters/gateways/StrategyApiGateway'
import { DEFAULT_MAP_ID, getMapDefinition } from '../../maps/definitions'
import { useEditorStore } from '../../store/editorStore'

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
const strategyController = new StrategyController(
  new StrategyApiGateway(),
  new CreateStrategyEntityUseCase(),
)

const strategyError = computed(() => {
  if (unsupportedMapId.value) {
    return t('editor.unsupportedMap', { mapId: unsupportedMapId.value })
  }

  return strategyErrorKey.value ? t(strategyErrorKey.value) : ''
})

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

interface DerivedPlayerContext {
  playerMoveContext?: PlayerMoveContext
  initialPosition: Position | null
}

function readStrategyId(): string | null {
  const value = route.query.strategyId

  return typeof value === 'string' && value ? value : null
}

function derivePlayerContextFromStrategy(strategy: Strategy): DerivedPlayerContext {
  const step = [...strategy.steps].sort((first, second) => first.order - second.order)[0]
  const teamPlayer = strategy.team.players[0]

  if (!step || !teamPlayer) {
    return { initialPosition: null }
  }

  const playerMoveContext: PlayerMoveContext = {
    strategyId: strategy.id,
    stepId: step.id,
    playerId: teamPlayer.id,
  }
  const playerPosition = step.playerPositions.find(
    (entry) => entry.playerId === teamPlayer.id,
  )?.position

  return {
    playerMoveContext,
    initialPosition: playerPosition ?? null,
  }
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

    if (!getMapDefinition(strategy.mapId)) {
      unsupportedMapId.value = strategy.mapId
      activeMapId.value = strategy.mapId
      return
    }

    activeMapId.value = strategy.mapId
  }

  const derivedPlayerContext = strategy
    ? derivePlayerContextFromStrategy(strategy)
    : { initialPosition: null }

  noStrategyPlayer.value = Boolean(strategy) && !derivedPlayerContext.playerMoveContext

  const instance = new Editor({
    playerMoveContext: derivedPlayerContext.playerMoveContext,
    mapId: strategy?.mapId,
    initialPosition: derivedPlayerContext.initialPosition,
    onPlayerPositionChange: editorStore.applyPlayerPositionChange,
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
    <h1 v-if="mapName && !loadingStrategy && !strategyError" class="editor-view__map-name">
      {{ mapName }}
    </h1>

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
    </div>

    <p v-if="noStrategyPlayer" class="editor-view__notice" role="status">
      {{ t('editor.noStrategyPlayer') }}
    </p>

    <p
      v-if="!loadingStrategy && !strategyError"
      class="editor-view__callout"
      data-testid="callout-status"
    >
      {{ editorStore.calloutStatus }}
    </p>
  </section>
</template>

<style scoped>
.editor-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: var(--content-max-width);
  padding: var(--space-2xl) var(--space-lg);
}

.map-canvas {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-bg-muted);
}

.editor-view__map-name {
  margin: 0;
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

.editor-view__callout {
  margin: 0;
  font-weight: 600;
}

.editor-view__notice {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

@media (max-width: 480px) {
  .editor-view {
    padding: var(--space-xl) var(--space-md);
  }
}
</style>
