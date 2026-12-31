<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  variant?: 'bevel' | 'primary' | 'dark' | 'danger'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
}>(), {
  variant: 'primary',
  type: 'button',
  disabled: false
})

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'bevel':
      return 'bg-[#ece9d8] text-black border-t-2 border-l-2 border-white border-b-2 border-r-2 border-black active:border-t-black active:border-l-black active:border-b-white active:border-r-white hover:bg-[#fffdf2]'
    case 'primary':
      return 'bg-backrooms-yellow text-black border border-backrooms-yellow hover:bg-white hover:border-white shadow'
    case 'danger':
      return 'bg-red-950/80 text-red-200 border border-red-500 hover:bg-red-900 shadow'
    case 'dark':
    default:
      return 'bg-backrooms-dark text-backrooms-yellow border-2 border-backrooms-border hover:border-backrooms-yellow'
  }
})
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="tactile-btn px-5 py-2.5 font-bold text-sm sm:text-base tracking-wider uppercase flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    :class="variantClasses"
  >
    <slot />
  </button>
</template>

