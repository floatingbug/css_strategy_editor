<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button, Input } from '@/shared/components'
import { useAuthStore } from '@/features/auth/store/authStore'

import { useTeamStore } from '../../store/teamStore'

const { t } = useI18n()
const teamStore = useTeamStore()
const authStore = useAuthStore()
const confirmingDelete = shallowRef(false)

const selectedTeam = computed(() => teamStore.selectedTeam)
const isOwner = computed(() => selectedTeam.value?.ownerId === authStore.user?.id)
const errorMessage = computed(() => (teamStore.errorKey ? t(teamStore.errorKey) : ''))
const noticeMessage = computed(() => (teamStore.noticeKey ? t(teamStore.noticeKey) : ''))

onMounted(() => {
  void teamStore.loadTeams()
})

function onSelect(teamId: string): void {
  confirmingDelete.value = false
  teamStore.selectTeam(teamId)
}

function onCreate(): void {
  void teamStore.createTeam()
}

function onAddMember(): void {
  void teamStore.addMember()
}

function onRemove(userId: string): void {
  void teamStore.removeMember(userId)
}

function onRename(): void {
  void teamStore.renameSelectedTeam()
}

function onDelete(): void {
  if (!confirmingDelete.value) {
    confirmingDelete.value = true
    return
  }

  confirmingDelete.value = false
  void teamStore.deleteSelectedTeam()
}
</script>

<template>
  <section class="teams-view">
    <header class="teams-header">
      <h1>{{ t('teams.title') }}</h1>
      <p class="muted">{{ t('teams.subtitle') }}</p>
    </header>

    <p v-if="errorMessage" class="feedback feedback--error" role="alert">{{ errorMessage }}</p>
    <p v-if="noticeMessage" class="feedback feedback--notice" role="status">
      {{ noticeMessage }}
    </p>

    <div class="teams-layout">
      <aside class="panel">
        <h2>{{ t('teams.createTitle') }}</h2>

        <form class="form" data-testid="create-team-form" @submit.prevent="onCreate">
          <Input id="team-name" v-model="teamStore.createForm.name" :label="t('teams.name')" />
          <Button type="submit" :label="t('teams.create')" :disabled="teamStore.saving" />
        </form>

        <h2>{{ t('teams.listTitle') }}</h2>

        <p v-if="teamStore.loading" class="muted">{{ t('teams.loading') }}</p>
        <p v-else-if="teamStore.teams.length === 0" class="muted">{{ t('teams.empty') }}</p>

        <ul v-else class="team-list">
          <li v-for="team in teamStore.teams" :key="team.id">
            <button
              type="button"
              class="team-list__item"
              data-testid="team-item"
              :class="{ 'team-list__item--active': team.id === teamStore.selectedTeamId }"
              :aria-pressed="team.id === teamStore.selectedTeamId"
              @click="onSelect(team.id)"
            >
              <span class="team-list__name">{{ team.name }}</span>
              <span class="team-list__meta">
                {{ t('teams.memberCount', { count: team.members.length }) }}
              </span>
            </button>
          </li>
        </ul>
      </aside>

      <section class="panel">
        <p v-if="!selectedTeam" class="muted">{{ t('teams.selectHint') }}</p>

        <template v-else>
          <header class="team-header">
            <div>
              <h2>{{ selectedTeam.name }}</h2>
              <p class="muted">
                {{ t('teams.memberCount', { count: selectedTeam.members.length }) }}
              </p>
            </div>
            <span class="badge">
              {{ isOwner ? t('teams.roleOwner') : t('teams.roleMember') }}
            </span>
          </header>

          <h3>{{ t('teams.membersTitle') }}</h3>

          <ul class="member-list">
            <li v-for="member in selectedTeam.members" :key="member.userId" class="member">
              <div class="member__info">
                <span class="member__name">{{ member.name }}</span>
                <span class="member__meta"> {{ member.email }} · #{{ member.userNumber }} </span>
              </div>

              <span class="badge">
                {{ member.role === 'owner' ? t('teams.roleOwner') : t('teams.roleMember') }}
              </span>

              <Button
                v-if="isOwner && member.role !== 'owner'"
                severity="danger"
                :label="t('teams.remove')"
                :disabled="teamStore.saving"
                @click="onRemove(member.userId)"
              />
            </li>
          </ul>

          <template v-if="isOwner">
            <form class="form" data-testid="add-member-form" @submit.prevent="onAddMember">
              <h3>{{ t('teams.addMemberTitle') }}</h3>
              <Input
                id="member-identifier"
                v-model="teamStore.addMemberForm.identifier"
                :label="t('teams.identifier')"
                :hint="t('teams.identifierHint')"
              />
              <Button type="submit" :label="t('teams.addMember')" :disabled="teamStore.saving" />
            </form>

            <form class="form" data-testid="rename-team-form" @submit.prevent="onRename">
              <h3>{{ t('teams.renameTitle') }}</h3>
              <Input
                id="team-rename"
                v-model="teamStore.renameForm.name"
                :label="t('teams.name')"
              />
              <Button type="submit" :label="t('teams.rename')" :disabled="teamStore.saving" />
            </form>

            <div class="danger-zone">
              <Button
                severity="danger"
                :label="confirmingDelete ? t('teams.deleteConfirm') : t('teams.delete')"
                :disabled="teamStore.saving"
                @click="onDelete"
              />
              <Button
                v-if="confirmingDelete"
                severity="secondary"
                :label="t('teams.cancel')"
                @click="confirmingDelete = false"
              />
            </div>
          </template>

          <p v-else class="muted">{{ t('teams.ownerOnlyHint') }}</p>
        </template>
      </section>
    </div>
  </section>
</template>

<style scoped>
.teams-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  width: 100%;
  max-width: var(--content-max-width);
  padding: var(--space-xl) var(--space-lg);
}

.teams-header h1 {
  margin: 0 0 var(--space-xs);
}

.teams-layout {
  display: grid;
  grid-template-columns: minmax(240px, 320px) minmax(0, 1fr);
  gap: var(--space-lg);
  align-items: start;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
}

.panel h2,
.panel h3 {
  margin: 0;
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.team-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.team-list__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  width: 100%;
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-bg-muted);
  color: var(--color-text);
  text-align: left;
  cursor: pointer;
}

.team-list__item:hover {
  border-color: var(--color-border-strong);
}

.team-list__item--active {
  border-color: var(--color-primary);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.team-list__name {
  font-weight: var(--font-weight-semibold);
}

.team-list__meta,
.member__meta,
.muted {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.team-header {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  align-items: start;
}

.team-header h2 {
  margin: 0 0 var(--space-2xs);
}

.team-header p {
  margin: 0;
}

.member-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.member {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.member__info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.member__name {
  font-weight: var(--font-weight-medium);
}

.member__meta {
  overflow-wrap: anywhere;
}

.badge {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-full);
  background-color: var(--color-bg-muted);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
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

.danger-zone {
  display: flex;
  gap: var(--space-sm);
  flex-wrap: wrap;
  padding-top: var(--space-md);
  border-top: 1px solid var(--color-border);
}

@media (max-width: 900px) {
  .teams-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .teams-view {
    padding: var(--space-lg) var(--space-md);
  }
}
</style>
