import type { RouteRecordRaw } from 'vue-router'

import AppLayout from '@/app/layouts/AppLayout.vue'

export default {
  path: '/dashboard',
  component: AppLayout,
  children: [
    {
      path: '',
      name: 'dashboard',
      component: () => import('../ui/views/DashboardView.vue'),
      meta: { requiresAuth: true },
    },
  ],
} satisfies RouteRecordRaw
