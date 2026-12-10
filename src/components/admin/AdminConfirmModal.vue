<script setup lang="ts">
import { AlertTriangle } from 'lucide-vue-next'
import { useLocaleStore } from '../../stores/locale'

const props = withDefaults(
  defineProps<{
    isOpen: boolean
    title: string
    message: string
    confirmText?: string
    cancelText?: string
    isLoading?: boolean
  }>(),
  {
    confirmText: '',
    cancelText: '',
    isLoading: false
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm'): void
}>()

const localeStore = useLocaleStore()
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    @click.self="!isLoading && emit('close')"
  >
    <div class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-md w-full p-5 space-y-4 shadow-2xl">
      <div class="flex items-start gap-3">
        <div class="p-2 rounded bg-red-500/10 border border-red-500/20 text-red-400 shrink-0">
          <AlertTriangle class="w-5 h-5" />
        </div>
        <div class="space-y-1.5 min-w-0">
          <h3 class="text-base font-bold text-white">{{ title }}</h3>
          <p class="text-xs text-zinc-400 leading-relaxed">{{ message }}</p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#222732]">
        <button
          type="button"
          @click="emit('close')"
          :disabled="isLoading"
          class="px-4 py-2 rounded text-xs font-mono font-medium bg-[#1c2230] text-zinc-300 hover:text-white hover:bg-[#262c3b] transition cursor-pointer disabled:opacity-50"
        >
          {{ cancelText || localeStore.t('Hủy Bỏ', 'Cancel') }}
        </button>
        <button
          type="button"
          @click="emit('confirm')"
          :disabled="isLoading"
          class="px-4 py-2 rounded text-xs font-mono font-bold bg-red-600 hover:bg-red-500 text-white transition cursor-pointer disabled:opacity-50"
        >
          {{ isLoading ? localeStore.t('Đang xử lý...', 'Processing...') : (confirmText || localeStore.t('Xác Nhận Xóa', 'Confirm Delete')) }}
        </button>
      </div>
    </div>
  </div>
</template>
