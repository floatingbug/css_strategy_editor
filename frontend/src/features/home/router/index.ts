import type { RouteRecordRaw } from 'vue-router'

import PublicLayout from '@/app/layouts/PublicLayout.vue'

export default {
  path: '/home',
  component: PublicLayout,
  children: [
    {
      path: '',
      name: 'home',
      component: () => import('../ui/views/HomeView.vue'),
      meta: { guestOnly: true },
    },
  ],
} satisfies RouteRecordRaw
