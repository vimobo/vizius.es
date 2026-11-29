import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'

const CodeView = () => import('./views/CodeView.vue')
const MusicView = () => import('./views/MusicView.vue')

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/code', name: 'code', component: CodeView },
    { path: '/music', name: 'music', component: MusicView },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})
