<script setup lang="ts">
import type { Component } from 'vue'

withDefaults(defineProps<{
  title: string
  icon?: Component
  iconColor?: string
  badge?: string
}>(), {
  iconColor: 'text-backrooms-yellow'
})
</script>

<template>
  <div class="flex flex-wrap items-center justify-between border-b border-backrooms-border pb-3 gap-2">
    <div class="flex items-center gap-2 font-bold text-base sm:text-lg lg:text-xl font-mono uppercase tracking-wider text-backrooms-yellow">
      <component :is="icon" v-if="icon" class="w-5 h-5 sm:w-6 sm:h-6 shrink-0" :class="iconColor" />
      <slot name="icon" />
      <span>{{ title }}</span>
    </div>

    <div class="flex items-center gap-3 font-mono text-xs sm:text-sm text-gray-300">
      <span v-if="badge" class="px-2.5 py-0.5 bg-backrooms-dark border border-backrooms-border text-xs text-gray-300">
        {{ badge }}
      </span>
      <slot name="actions" />
    </div>
  </div>
</template>

