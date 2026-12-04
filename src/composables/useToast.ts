import { ref } from 'vue'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastMessage {
  id: number
  message: string
  type: ToastType
}

const toasts = ref<ToastMessage[]>([])
let nextId = 1

export function dismissToast(id: number): void {
  toasts.value = toasts.value.filter((toast) => toast.id !== id)
}

export function showToast(
  message: string,
  type: ToastType = 'success',
  duration = 3600,
): void {
  const id = nextId
  nextId += 1
  toasts.value.push({ id, message, type })
  if (typeof window !== 'undefined') {
    window.setTimeout(() => dismissToast(id), duration)
  }
}

export function useToast() {
  return {
    toasts,
    showToast,
    dismissToast,
  }
}
