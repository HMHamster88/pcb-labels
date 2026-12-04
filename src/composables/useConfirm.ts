import { ref } from 'vue'

export interface ConfirmOptions {
  title: string
  message: string
  confirmText: string
  cancelText: string
  danger?: boolean
}

const state = ref<ConfirmOptions | null>(null)
let resolver: ((value: boolean) => void) | null = null

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  if (resolver) {
    const previous = resolver
    resolver = null
    previous(false)
  }
  state.value = options
  return new Promise<boolean>((resolve) => {
    resolver = resolve
  })
}

export function resolveConfirm(value: boolean): void {
  const current = resolver
  resolver = null
  state.value = null
  current?.(value)
}

export function useConfirm() {
  return {
    state,
    confirmDialog,
    resolveConfirm,
  }
}
