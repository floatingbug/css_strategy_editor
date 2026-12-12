<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { Sidebar, Topbar, UserMenu } from '@/shared/components'
import { useAuthStore } from '@/features/auth/store/authStore'

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()

async function onSignOut() {
  await authStore.signOut()
  await router.push('/')
}
</script>

<template>
  <div class="app-layout">
    <Topbar class="topbar">
      <template #start>
        <nav class="topbar-nav" :aria-label="t('nav.main')">
          <RouterLink class="nav-link" :to="{ name: 'dashboard' }">
            {{ t('nav.dashboard') }}
          </RouterLink>
          <RouterLink class="nav-link" :to="{ name: 'editor' }">
            {{ t('nav.editor') }}
          </RouterLink>
          <RouterLink class="nav-link" :to="{ name: 'strategies' }">
            {{ t('nav.strategies') }}
          </RouterLink>
          <RouterLink class="nav-link" :to="{ name: 'teams' }">
            {{ t('nav.teams') }}
          </RouterLink>
        </nav>
      </template>

      <template #end>
        <div class="topbar-end">
          <UserMenu
            :user-name="authStore.user?.name ?? ''"
            :user-email="authStore.user?.email ?? ''"
            @sign-out="onSignOut"
          />
        </div>
      </template>
    </Topbar>

    <Sidebar class="sidebar">
      <RouterLink class="nav-link" :to="{ name: 'dashboard' }">
        {{ t('nav.dashboard') }}
      </RouterLink>
      <RouterLink class="nav-link" :to="{ name: 'editor' }">
        {{ t('nav.editor') }}
      </RouterLink>
      <RouterLink class="nav-link" :to="{ name: 'strategies' }">
        {{ t('nav.strategies') }}
      </RouterLink>
      <RouterLink class="nav-link" :to="{ name: 'teams' }">
        {{ t('nav.teams') }}
      </RouterLink>
    </Sidebar>

    <div class="main">
      <RouterView />
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.topbar {
  grid-area: topbar;
  width: 100%;
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
}

.topbar-nav {
  display: flex;
  gap: var(--space-xs);
}

.nav-link {
  display: block;
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
  transition:
    color var(--duration-fast) var(--ease-standard),
    background-color var(--duration-fast) var(--ease-standard);
}

.nav-link:hover {
  color: var(--color-text);
  background-color: var(--color-bg-muted);
}

.nav-link.router-link-active {
  color: var(--color-primary-contrast);
  background-color: var(--color-primary);
}

.sidebar {
  grid-area: sidebar;
  width: var(--sidebar-width);
  height: 100dvh;
  position: sticky;
  top: 0;
  display: none;
  background-color: var(--color-bg-muted);
  border-right: 1px solid var(--color-border);
}

.main {
  grid-area: main;
  width: 100%;
  display: flex;
  justify-content: center;
  padding: var(--space-lg) var(--space-md) var(--space-2xl);
}

@media (min-width: 1024px) {
  .app-layout {
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-rows: auto 1fr;
    grid-template-areas:
      'sidebar topbar'
      'sidebar main';
    user-select: none;
  }

  .sidebar {
    display: block;
  }

  .topbar-nav {
    display: none;
  }
}
</style>
