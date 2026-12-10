<script setup lang="ts">
import { computed } from 'vue'
import { AlertCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  type?: 'success' | 'error' | 'warning' | 'info'
  message?: string
}>(), {
  type: 'info'
})

const iconComponent = computed(() => {
  switch (props.type) {
    case 'success': return CheckCircle2
    case 'error': return AlertCircle
    case 'warning': return AlertTriangle
    default: return Info
  }
})

const themeClasses = computed(() => {
  switch (props.type) {
    case 'success':
      return 'border-emerald-500 bg-emerald-950/60 text-emerald-300'
    case 'error':
      return 'border-backrooms-rec bg-red-950/60 text-red-300'
    case 'warning':
      return 'border-backrooms-yellow bg-yellow-950/40 text-backrooms-yellow'
    default:
      return 'border-cyan-500 bg-cyan-950/40 text-cyan-300'
  }
})
</script>

<template>
  <div 
    class="border p-3 text-xs font-mono flex items-start gap-2.5 shadow-md transition-all duration-200"
    :class="themeClasses"
  >
    <component :is="iconComponent" class="w-4 h-4 shrink-0 mt-0.5" />
    <div class="flex-1 leading-relaxed">
      <slot>{{ message }}</slot>
    </div>
  </div>
</template>

