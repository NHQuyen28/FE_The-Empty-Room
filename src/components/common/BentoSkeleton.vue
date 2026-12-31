<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'dashboard' | 'store'
  }>(),
  {
    variant: 'dashboard'
  }
)
</script>

<template>
  <!-- Admin Dashboard Asymmetric Bento Skeleton -->
  <div v-if="variant === 'dashboard'" class="space-y-6" aria-busy="true">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-6 h-32 rounded-lg border border-[#222732] bg-[#11141c] p-5 space-y-3">
        <div class="h-3 w-32 rounded board-skeleton"></div>
        <div class="h-8 w-52 rounded board-skeleton"></div>
        <div class="h-3 w-48 rounded board-skeleton opacity-60"></div>
      </div>
      <div class="lg:col-span-3 h-32 rounded-lg border border-[#222732] bg-[#11141c] p-5 space-y-3">
        <div class="h-3 w-24 rounded board-skeleton"></div>
        <div class="h-8 w-24 rounded board-skeleton"></div>
        <div class="h-3 w-32 rounded board-skeleton opacity-60"></div>
      </div>
      <div class="lg:col-span-3 h-32 rounded-lg border border-[#222732] bg-[#11141c] p-5 space-y-3">
        <div class="h-3 w-24 rounded board-skeleton"></div>
        <div class="h-8 w-24 rounded board-skeleton"></div>
        <div class="h-3 w-32 rounded board-skeleton opacity-60"></div>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-6">
      <div class="h-72 rounded-lg border border-[#222732] bg-[#11141c] p-5 space-y-4">
        <div class="flex justify-between items-center">
          <div class="h-4 w-56 rounded board-skeleton"></div>
          <div class="h-7 w-44 rounded board-skeleton"></div>
        </div>
        <div class="h-48 w-full rounded board-skeleton opacity-50"></div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-5 h-56 rounded-lg border border-[#222732] bg-[#11141c] p-5 space-y-4">
        <div class="h-4 w-44 rounded board-skeleton"></div>
        <div class="h-32 w-full rounded board-skeleton opacity-50"></div>
      </div>
      <div class="lg:col-span-7 h-56 rounded-lg border border-[#222732] bg-[#11141c] p-5 space-y-4">
        <div class="h-4 w-48 rounded board-skeleton"></div>
        <div class="h-32 w-full rounded board-skeleton opacity-50"></div>
      </div>
    </div>
  </div>

  <!-- Store Bento & Catalog Skeleton -->
  <div v-else class="space-y-8" aria-busy="true">
    <div class="border border-backrooms-border bg-backrooms-surface p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-7 space-y-4">
        <div class="h-5 w-48 retro-skeleton"></div>
        <div class="h-10 w-3/4 retro-skeleton"></div>
        <div class="h-16 w-full retro-skeleton opacity-70"></div>
        <div class="flex gap-3 pt-2">
          <div class="h-10 w-36 retro-skeleton"></div>
          <div class="h-10 w-28 retro-skeleton opacity-70"></div>
        </div>
      </div>
      <div class="lg:col-span-5 flex justify-center lg:justify-end">
        <div class="w-64 aspect-[3/4] retro-skeleton"></div>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <div v-for="i in 4" :key="i" class="border border-backrooms-border bg-backrooms-surface p-4 space-y-3">
        <div class="aspect-[3/4] w-full retro-skeleton"></div>
        <div class="h-5 w-2/3 retro-skeleton"></div>
        <div class="flex justify-between pt-2">
          <div class="h-5 w-24 retro-skeleton"></div>
          <div class="h-7 w-20 retro-skeleton"></div>
        </div>
      </div>
    </div>
  </div>
</template>

