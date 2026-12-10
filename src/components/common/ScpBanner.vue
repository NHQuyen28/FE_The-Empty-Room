<script setup lang="ts">
import { AlertTriangle } from 'lucide-vue-next'

withDefaults(defineProps<{
  title?: string
  statusText?: string
  statusColor?: 'rec' | 'emerald' | 'yellow' | 'blue'
  showStatusDot?: boolean
}>(), {
  statusColor: 'rec',
  showStatusDot: true
})
</script>

<template>
  <div class="border-2 border-backrooms-border bg-backrooms-surface p-3 sm:p-3.5 text-sm sm:text-base flex flex-wrap items-center justify-between gap-3 shadow-lg font-mono">
    <div class="flex items-center gap-2 text-backrooms-yellow font-bold">
      <slot name="icon">
        <AlertTriangle class="w-4 h-4 sm:w-5 sm:h-5 text-backrooms-rec shrink-0" />
      </slot>
      <slot>
        <span class="tracking-wide uppercase">{{ title }}</span>
      </slot>
    </div>

    <div v-if="$slots.right || statusText" class="flex items-center gap-2 font-mono text-xs sm:text-sm text-gray-300 bg-backrooms-dark px-2.5 py-1 border border-backrooms-border">
      <slot name="right">
        <span 
          v-if="showStatusDot"
          class="w-2.5 h-2.5 rounded-full"
          :class="{
            'bg-backrooms-rec animate-rec': statusColor === 'rec',
            'bg-emerald-400 animate-pulse': statusColor === 'emerald',
            'bg-backrooms-yellow': statusColor === 'yellow',
            'bg-blue-400': statusColor === 'blue'
          }"
        ></span>
        <span :class="{ 'text-emerald-400 font-bold uppercase': statusColor === 'emerald' }">
          {{ statusText }}
        </span>
      </slot>
    </div>
  </div>
</template>

