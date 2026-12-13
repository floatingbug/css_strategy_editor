<script setup lang="ts">
import { computed, onMounted, reactive, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { Button, Input } from '@/shared/components'
import { useTeamStore } from '@/features/teams/store/teamStore'

import { useStrategyStore } from '../../store/strategyStore'

type TeamSide = 'T' | 'CT'

const MAP_ITEMS = [
  { id: 'de_mirage', labelKey: 'maps.de_mirage' },
  { id: 'de_dust2', labelKey: 'maps.de_dust2' },
  { id: 'de_inferno', labelKey: 'maps.de_inferno' },
] as const

const { t } = useI18n()
const router = useRouter()
const strategyStore = useStrategyStore()
const teamStore = useTeamStore()
const formErrorKey = shallowRef<string | null>(null)

const form = reactive({
  name: '',
  mapId: 'de_mirage',
  teamId: '',
  side: 'T' as TeamSide,
})

const noTeams = computed(() => !teamStore.loading && teamStore.teams.length === 0)
const selectedTeam = computed(() => teamStore.teams.find((team) => team.id === form.teamId) ?? null)
const errorMessage = computed(() => {
  const key = formErrorKey.value ?? strategyStore.errorKey ?? teamStore.errorKey

  return key ? t(key) : ''
})

onMounted(async () => {
  await teamStore.loadTeams()

  if (!form.teamId) {
    form.teamId = teamStore.teams[0]?.id ?? ''
  }
})

async function onSubmit(): Promise<void> {
  formErrorKey.value = null

  const name = form.name.trim()

  if (!name) {
    formErrorKey.value = 'strategyCreate.errors.requiredName'
    return
  }

  if (!form.teamId) {
    formErrorKey.value = 'strategyCreate.errors.requiredTeam'
    return
  }

  const strategyDto = await strategyStore.createStrategy({
    name,
    mapId: form.mapId,
    team: {
      id: form.teamId,
      side: form.side,
    },
    bots: [],
    steps: [],
  })

  if (strategyDto) {
    await router.replace({ name: 'strategies', query: { created: '1' } })
  }
}

function onCancel(): void {
  void router.push({ name: 'strategies' })
}
</script>

<template>
  <section class="create-strategy-view">
    <header class="create-header">
      <h1>{{ t('strategyCreate.title') }}</h1>
      <p class="muted">{{ t('strategyCreate.subtitle') }}</p>
    </header>

    <p v-if="errorMessage" class="feedback feedback--error" role="alert">{{ errorMessage }}</p>

    <p v-if="noTeams" class="feedback" data-testid="no-teams">
      {{ t('strategyCreate.noTeams') }}
      <RouterLink :to="{ name: 'teams' }">{{ t('strategyCreate.goToTeams') }}</RouterLink>
    </p>

    <form class="form" data-testid="create-strategy-form" @submit.prevent="onSubmit">
      <Input id="strategy-name" v-model="form.name" :label="t('strategyCreate.name')" required />

      <div class="field">
        <label class="field__label" for="strategy-map">{{ t('strategyCreate.map') }}</label>
        <select id="strategy-map" v-model="form.mapId" class="field__control">
          <option v-for="item in MAP_ITEMS" :key="item.id" :value="item.id">
            {{ t(item.labelKey) }}
          </option>
        </select>
      </div>

      <div class="field">
        <label class="field__label" for="strategy-team">{{ t('strategyCreate.team') }}</label>
        <select
          id="strategy-team"
          v-model="form.teamId"
          class="field__control"
          :disabled="teamStore.loading || noTeams"
        >
          <option v-if="teamStore.loading" value="">
            {{ t('strategyCreate.loadingTeams') }}
          </option>
          <option v-else-if="noTeams" value="">
            {{ t('strategyCreate.noTeamsOption') }}
          </option>
          <option v-for="team in teamStore.teams" :key="team.id" :value="team.id">
            {{ team.name }}
          </option>
        </select>
      </div>

      <div v-if="selectedTeam" class="field" data-testid="team-players">
        <span class="field__label">{{ t('strategyCreate.players') }}</span>
        <ul v-if="selectedTeam.members.length > 0" class="player-list">
          <li v-for="member in selectedTeam.members" :key="member.userId" class="player-list__item">
            {{ member.name }}
          </li>
        </ul>
        <p v-else class="muted">{{ t('strategyCreate.noPlayers') }}</p>
      </div>

      <div class="field">
        <label class="field__label" for="strategy-side">{{ t('strategyCreate.side') }}</label>
        <select id="strategy-side" v-model="form.side" class="field__control">
          <option value="T">{{ t('strategyCreate.sideT') }}</option>
          <option value="CT">{{ t('strategyCreate.sideCT') }}</option>
        </select>
      </div>

      <div class="actions">
        <Button
          type="submit"
          :label="t('strategyCreate.submit')"
          :disabled="strategyStore.saving || teamStore.loading || noTeams"
          data-testid="create-strategy-submit"
        />
        <Button severity="secondary" :label="t('strategyCreate.cancel')" @click="onCancel" />
      </div>
    </form>
  </section>
</template>

<style scoped>
.create-strategy-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: 640px;
  padding: var(--space-xl) var(--space-lg);
}

.create-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.create-header h1 {
  margin: 0;
}

.muted {
  margin: 0;
  color: var(--color-text-muted);
}

.feedback {
  margin: 0;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-muted);
  font-size: var(--font-size-sm);
}

.feedback--error {
  border-color: var(--color-danger);
  background-color: transparent;
  color: var(--color-danger);
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.field__label {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text);
}

.field__control {
  width: 100%;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  color: var(--color-text);
}

.field__control:focus {
  border-color: var(--color-primary);
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.player-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.player-list__item {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-muted);
  font-size: var(--font-size-sm);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
  padding-top: var(--space-sm);
}

@media (max-width: 480px) {
  .create-strategy-view {
    padding: var(--space-lg) var(--space-md);
  }
}
</style>
