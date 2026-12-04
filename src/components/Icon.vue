<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    size?: number
  }>(),
  { size: 16 },
)

const icons: Record<string, string[]> = {
  grid: ['M4 4h16v16H4z', 'M4 9h16', 'M4 15h16', 'M9 4v16', 'M15 4v16'],
  cut: ['M4 4h16v16H4z', 'M8 4v16', 'M16 4v16', 'M4 8h16', 'M4 16h16'],
  print: [
    'M7 8V4h10v4',
    'M5 8h14a1 1 0 0 1 1 1v7H4V9a1 1 0 0 1 1-1z',
    'M7 13h10v7H7z',
    'M17 11h.01',
  ],
  download: ['M12 3v12', 'm8 11 4 4 4-4', 'M5 19h14'],
  upload: ['M12 21V9', 'm8 13 4-4 4 4', 'M5 5h14'],
  save: ['M5 4h11l3 3v13H5z', 'M8 4v6h7V4', 'M8 20v-6h8v6'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'm20 20-4-4'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5', 'M14 11v5'],
  copy: ['M8 8h11v11H8z', 'M5 16V5h11'],
  'chevron-left': ['m15 5-7 7 7 7'],
  'chevron-right': ['m9 5 7 7-7 7'],
  'chevron-up': ['m5 15 7-7 7 7'],
  'chevron-down': ['m5 9 7 7 7-7'],
  x: ['m6 6 12 12', 'm18 6-12 12'],
  check: ['m5 12 4 4L19 6'],
  edit: ['M4 20h4l11-11-4-4L4 16z', 'm13 5 4 4'],
  settings: [
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    'M12 2v3',
    'M12 19v3',
    'M2 12h3',
    'M19 12h3',
    'm5 5 2 2',
    'm17 17 2 2',
    'm19 5-2 2',
    'm7 17-2 2',
  ],
  mirror: ['M7 5v14', 'M17 5v14', 'M4 12h16', 'm7 8-3 4 3 4', 'm17 8 3 4-3 4'],
  rotate: ['M20 11a8 8 0 1 0-2.34 5.66', 'M20 4v7h-7'],
  file: ['M6 3h8l4 4v14H6z', 'M14 3v5h5'],
  globe: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M3 12h18', 'M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z'],
  warning: ['M12 3 2 20h20z', 'M12 9v5', 'M12 17h.01'],
  info: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 11v5', 'M12 8h.01'],
  list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  external: ['M14 4h6v6', 'm20 4-9 9', 'M20 14v6H4V4h6'],
}

const paths = computed(() => icons[props.name] ?? icons.info)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="icon"
  >
    <path v-for="(path, index) in paths" :key="index" :d="path" />
  </svg>
</template>
