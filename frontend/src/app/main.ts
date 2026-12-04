import { createApp } from 'vue'

import App from '../App.vue'
import router from './router'
import i18n from './i18n'
import { pinia } from './pinia'
import { initTheme } from '../shared/theme/theme'
import '@/shared/styles/index.css'

const app = createApp(App)

app.use(pinia)
app.use(router)
app.use(i18n)

initTheme()

app.mount('#app')
