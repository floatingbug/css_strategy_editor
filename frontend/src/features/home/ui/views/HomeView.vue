<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { Button } from '@/shared/components'

const { t } = useI18n()
const router = useRouter()

const features = ['editor', 'teams', 'collaboration'] as const

function goToSignIn(): void {
  void router.push({ name: 'sign-in' })
}

function goToSignUp(): void {
  void router.push({ name: 'sign-up' })
}
</script>

<template>
  <section class="home-view">
    <div class="home-hero">
      <p class="eyebrow">{{ t('home.eyebrow') }}</p>
      <h1>{{ t('home.title') }}</h1>
      <p class="home-description">{{ t('home.description') }}</p>
      <p class="muted">{{ t('home.signInHint') }}</p>

      <div class="home-actions">
        <Button :label="t('auth.signIn')" @click="goToSignIn" />
        <Button severity="secondary" :label="t('auth.signUp')" @click="goToSignUp" />
      </div>
    </div>

    <ul class="feature-list">
      <li v-for="feature in features" :key="feature" class="feature">
        <h2>{{ t(`home.features.${feature}.title`) }}</h2>
        <p class="muted">{{ t(`home.features.${feature}.description`) }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.home-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xl);
  width: 100%;
  max-width: var(--content-max-width);
  padding: var(--space-2xl) var(--space-lg);
}

.home-hero {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  max-width: 720px;
}

.eyebrow {
  margin: 0;
  color: var(--color-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
}

h1 {
  margin: 0;
  font-size: var(--font-size-3xl);
  line-height: var(--line-height-tight);
}

.home-description {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-lg);
  line-height: var(--line-height-normal);
}

.muted {
  margin: 0;
  color: var(--color-text-muted);
}

.home-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.feature-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-md);
  margin: 0;
  padding: 0;
  list-style: none;
}

.feature {
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
}

.feature h2 {
  margin: 0 0 var(--space-xs);
  font-size: var(--font-size-lg);
}

@media (max-width: 480px) {
  .home-view {
    padding: var(--space-xl) var(--space-md);
  }
}
</style>
