import type { RouteRecordRaw } from 'vue-router'
import PublicLayout from '@/app/layouts/PublicLayout.vue'

export default {
  path: '/editor',
  component: PublicLayout,
  children: [
    {
      path: '',
      name: 'editor',
      component: () => import('../views/EditorView.vue'),
    },
  ],
} satisfies RouteRecordRaw
