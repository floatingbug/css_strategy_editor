import type { RouteRecordRaw } from 'vue-router'

import AppLayout from '@/app/layouts/AppLayout.vue'

export default {
  path: '/teams',
  component: AppLayout,
  children: [
    {
      path: '',
      name: 'teams',
      component: () => import('../ui/views/TeamsView.vue'),
      meta: { requiresAuth: true },
    },
  ],
} satisfies RouteRecordRaw
