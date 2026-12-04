import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

import authRoutes from '@/features/auth/router'
import editorRoutes from '@/features/editor/presentation/router'
import notFoundRoutes from '@/features/not-found/router'
// Weitere Feature-Router hier importieren, z. B.:
// import recipeRoutes from '@/features/recipe/router'

import { installAuthGuard } from './guards'

const routes: RouteRecordRaw[] = [
  // Der Editor ist die Startseite; /editor bleibt als direkte Route bestehen.
  { path: '/', redirect: { name: 'editor' } },
  editorRoutes,
  authRoutes,
  // Feature-Router mit geschützten Seiten setzen `meta: { requiresAuth: true }`.
  notFoundRoutes,
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

installAuthGuard(router)

export default router
