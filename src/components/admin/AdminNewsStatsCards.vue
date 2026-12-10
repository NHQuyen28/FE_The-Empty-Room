<script setup lang="ts">
import { Globe, FileEdit } from 'lucide-vue-next'
import type { NewsStatsSummary } from '../../types/admin'
import { useLocaleStore } from '../../stores/locale'

defineProps<{
  stats: NewsStatsSummary
}>()

const localeStore = useLocaleStore()
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <!-- Card 1: Đã Xuất Bản -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg relative overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition-colors shadow-lg shadow-black/40">
      <div class="flex items-start justify-between">
        <div>
          <span class="text-xs uppercase font-mono tracking-wider text-zinc-400 block mb-1">
            {{ localeStore.t('Đã Xuất Bản Trực Tuyến', 'Published Online') }}
          </span>
          <div class="text-2xl font-bold font-mono text-emerald-400 tracking-tight">
            {{ stats.publishedCount }}
            <span class="text-xs font-normal text-zinc-400 ml-1">{{ localeStore.t('đang hiển thị', 'live') }}</span>
          </div>
        </div>
        <div class="p-2.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
          <Globe class="w-5 h-5" />
        </div>
      </div>
      <div class="mt-4 pt-3 border-t border-[#1c2230] flex items-center text-xs">
        <span class="text-emerald-400 font-mono font-medium">{{ localeStore.t('Người chơi xem được', 'Visible to players') }}</span>
      </div>
    </div>

    <!-- Card 3: Bản Nháp -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg relative overflow-hidden flex flex-col justify-between hover:border-zinc-500/40 transition-colors shadow-lg shadow-black/40">
      <div class="flex items-start justify-between">
        <div>
          <span class="text-xs uppercase font-mono tracking-wider text-zinc-400 block mb-1">
            {{ localeStore.t('Bản Thảo / Lưu Nháp', 'Drafts') }}
          </span>
          <div class="text-2xl font-bold font-mono text-zinc-300 tracking-tight">
            {{ stats.draftCount }}
            <span class="text-xs font-normal text-zinc-400 ml-1">{{ localeStore.t('bản nháp', 'drafts') }}</span>
          </div>
        </div>
        <div class="p-2.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-400">
          <FileEdit class="w-5 h-5" />
        </div>
      </div>
      <div class="mt-4 pt-3 border-t border-[#1c2230] flex items-center text-xs">
        <span class="text-zinc-400 font-mono font-medium">{{ localeStore.t('Chỉ Admin thấy', 'Admin only') }}</span>
      </div>
    </div>
  </div>
</template>
