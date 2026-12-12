import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

import authRoutes from '@/features/auth/router'
import dashboardRoutes from '@/features/dashboard/router'
import editorRoutes from '@/features/editor/router'
import homeRoutes from '@/features/home/router'
import strategiesRoutes from '@/features/strategies/router'
import teamsRoutes from '@/features/teams/router'
import notFoundRoutes from '@/features/not-found/router'

import { installAuthGuard } from './guards'

const rootPlaceholder = { template: '<div />' }

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'root', component: rootPlaceholder },
  homeRoutes,
  dashboardRoutes,
  editorRoutes,
  authRoutes,
  strategiesRoutes,
  teamsRoutes,
  notFoundRoutes,
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

installAuthGuard(router)

export default router
