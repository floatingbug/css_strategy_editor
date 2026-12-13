<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { Logo, Topbar, Footer } from '@/shared/components'
import { useAuthStore } from '@/features/auth/store/authStore'
import { AuthButtons } from './components'

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const isEditor = computed(() => route.name === 'editor')
const showFooter = computed(() => !isEditor.value)

const routes: Record<string, string> = {
  signIn: '/auth/sign-in',
  signUp: '/auth/sign-up',
}

async function onAuthButtonActions({ action }: { action: string }) {
  if (action === 'signOut') {
    await authStore.signOut()
    await router.push('/')
    return
  }

  const path = routes[action]

  if (path) {
    router.push(path)
  }
}
</script>

<template>
  <div class="topbar-container" :class="{ 'topbar-container--editor': isEditor }">
    <header>
      <Topbar>
        <template #start>
          <div class="nav-primary">
            <Logo @logo:press="router.push('/')" />
          </div>
        </template>

        <template #end>
          <div class="nav-end">
            <RouterLink class="nav-link" to="/">
              {{ authStore.isAuthenticated ? t('nav.dashboard') : t('nav.home') }}
            </RouterLink>

            <RouterLink
              v-if="authStore.isAuthenticated"
              class="nav-link"
              :to="{ name: 'strategies' }"
            >
              {{ t('nav.strategies') }}
            </RouterLink>

            <RouterLink v-if="authStore.isAuthenticated" class="nav-link" :to="{ name: 'teams' }">
              {{ t('nav.teams') }}
            </RouterLink>

            <AuthButtons
              :is-authenticated="authStore.isAuthenticated"
              :user-name="authStore.user?.name ?? ''"
              @authButton:action="onAuthButtonActions"
            />
          </div>
        </template>
      </Topbar>
    </header>

    <main>
      <RouterView />
    </main>

    <footer v-if="showFooter">
      <Footer />
    </footer>
  </div>
</template>

<style scoped>
.topbar-container {
  min-height: 100%;
  display: grid;
  grid-template-rows: auto 1fr auto;
  grid-template-columns: 1fr;
}

.topbar-container--editor {
  height: 100dvh;
  grid-template-rows: auto 1fr;
}

.topbar-container--editor main {
  min-height: 0;
  overflow: hidden;
}

header {
  min-height: var(--topbar-height);
}

footer {
  min-height: var(--footer-height);
}

.nav-primary {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: var(--space-md);
}

.nav-end {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.nav-link {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
}

.nav-link:hover {
  color: var(--color-text);
}
</style>
