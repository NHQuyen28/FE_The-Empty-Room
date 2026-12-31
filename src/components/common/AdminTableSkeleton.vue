<script setup lang="ts">
withDefaults(
  defineProps<{
    rows?: number
    columns?: number
  }>(),
  {
    rows: 6,
    columns: 6
  }
)
</script>

<template>
  <div class="w-full border border-[#222732] rounded-lg overflow-hidden bg-[#0e1118]" aria-busy="true">
    <!-- Skeleton Header -->
    <div class="px-4 py-3 bg-[#151922] border-b border-[#222732] grid gap-4" :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }">
      <div
        v-for="c in columns"
        :key="`h-${c}`"
        class="h-3 rounded board-skeleton"
        :class="c === 1 ? 'w-3/4' : c === columns ? 'w-1/2 ml-auto' : 'w-2/3'"
      ></div>
    </div>

    <!-- Skeleton Rows -->
    <div class="divide-y divide-[#1b202d]">
      <div
        v-for="r in rows"
        :key="`r-${r}`"
        class="px-4 py-3.5 grid gap-4 items-center"
        :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }"
      >
        <div
          v-for="c in columns"
          :key="`c-${r}-${c}`"
          class="space-y-1.5"
        >
          <div
            class="h-3.5 rounded board-skeleton"
            :class="c === 1 ? 'w-5/6' : c === columns ? 'w-14 ml-auto' : 'w-3/4'"
          ></div>
          <div
            v-if="c === 1"
            class="h-2.5 w-1/2 rounded board-skeleton opacity-60"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>

