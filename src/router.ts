import { createRouter, createWebHashHistory } from 'vue-router'
import ProjectsView from '@/views/ProjectsView.vue'
import ProjectEditorView from '@/views/ProjectEditorView.vue'
import LabelLibraryView from '@/views/LabelLibraryView.vue'
import PrintView from '@/views/PrintView.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'projects', component: ProjectsView },
    { path: '/labels', name: 'labels', component: LabelLibraryView },
    { path: '/project/:id', name: 'project', component: ProjectEditorView },
    {
      path: '/print/:id',
      name: 'print',
      component: PrintView,
      meta: { print: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})
