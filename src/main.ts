import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { installCanvasTextMeasurer } from './lib/text-measure'
import { useAppStore } from './stores/app'
import './styles/main.css'

installCanvasTextMeasurer()

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)
app.use(router)

const store = useAppStore(pinia)
store.load()
store.startAutosave()

app.mount('#app')
