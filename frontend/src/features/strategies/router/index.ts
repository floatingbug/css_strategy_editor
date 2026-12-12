import type { RouteRecordRaw } from 'vue-router'

import AppLayout from '@/app/layouts/AppLayout.vue'

export default {
  path: '/strategies',
  component: AppLayout,
  children: [
    {
      path: '',
      name: 'strategies',
      component: () => import('../ui/views/StrategiesView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: 'new',
      name: 'strategy-create',
      component: () => import('../ui/views/CreateStrategyView.vue'),
      meta: { requiresAuth: true },
    },
  ],
} satisfies RouteRecordRaw
