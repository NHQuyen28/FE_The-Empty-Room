<script setup lang="ts">
import { watch, onMounted, onUnmounted } from 'vue'
import { X } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  isOpen: boolean
  title?: string
  subtitle?: string
  maxWidth?: string
  disableCrt?: boolean
}>(), {
  maxWidth: 'max-w-2xl',
  disableCrt: false
})

const emit = defineEmits<{
  (e: 'close'): void
}>()

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.isOpen) {
    emit('close')
  }
}

const lockBodyScroll = (locked: boolean) => {
  if (typeof document === 'undefined') return
  document.body.style.overflow = locked ? 'hidden' : ''
}

watch(() => props.isOpen, (open) => {
  lockBodyScroll(open)
}, { immediate: true })

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  lockBodyScroll(false)
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 flex items-center justify-center p-2.5 sm:p-4"
        :class="[
          disableCrt
            ? 'z-[10000] no-crt-modal bg-black/88'
            : 'z-50 bg-black/80 backdrop-blur-md'
        ]"
        @click.self="emit('close')"
      >
        <div
          class="w-full mx-auto border border-backrooms-border shadow-2xl overflow-hidden flex flex-col font-terminal"
          :class="[
            maxWidth,
            disableCrt ? 'bg-[#12100d] border-2' : 'tactical-glass border-backrooms-yellow/25'
          ]"
        >
          <!-- Modal Header -->
          <div class="p-3.5 sm:p-4 bg-backrooms-surface/90 border-b border-backrooms-border flex items-center justify-between gap-2">
            <div class="space-y-0.5 min-w-0">
              <h3 class="text-sm sm:text-base font-classic font-bold text-white tracking-wide truncate">
                {{ title }}
              </h3>
              <p v-if="subtitle" class="text-[11px] sm:text-xs font-mono text-backrooms-yellow line-clamp-2">
                {{ subtitle }}
              </p>
            </div>
            <button
              @click="emit('close')"
              class="tactile-btn p-1 border border-backrooms-border bg-black/60 text-gray-400 hover:text-white hover:border-backrooms-yellow cursor-pointer shrink-0"
              title="Đóng (ESC)"
            >
              <X class="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          <!-- Modal Body -->
          <div class="p-3.5 sm:p-5 overflow-y-auto max-h-[82dvh] retro-scrollbar">
            <slot />
          </div>

          <!-- Modal Footer -->
          <div v-if="$slots.footer" class="p-3.5 sm:p-4 bg-backrooms-surface/90 border-t border-backrooms-border flex items-center justify-end gap-3">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

