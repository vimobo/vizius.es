import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router.js'
import { installDucking } from './sound/ducking.js'
import { installSound } from './sound/index.js'
import { installParticleSound } from './sound/particles.js'
import './styles/main.css'

const app = createApp(App).use(router)
installSound()
installDucking()
installParticleSound(() => router.currentRoute.value.name)
router.isReady().then(() => app.mount('#app'))
