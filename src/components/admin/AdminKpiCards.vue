<script setup lang="ts">
import { Wallet, Users, CheckCircle2 } from 'lucide-vue-next'
import type { AdminMetric } from '../../types/admin'

defineProps<{
  kpis: AdminMetric[]
}>()

const cardThemes: Record<string, {
  icon: any
  borderHover: string
  valueColor: string
  iconBox: string
  badgeClass: string
}> = {
  'kpi-revenue': {
    icon: Wallet,
    borderHover: 'hover:border-amber-400/45',
    valueColor: 'text-amber-300',
    iconBox: 'bg-amber-400/10 text-amber-400 border-amber-400/25',
    badgeClass: 'bg-amber-400/10 text-amber-300 border-amber-400/25'
  },
  'kpi-users': {
    icon: Users,
    borderHover: 'hover:border-sky-400/40',
    valueColor: 'text-sky-300',
    iconBox: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
    badgeClass: 'bg-sky-500/10 text-sky-300 border-sky-500/25'
  },
  'kpi-orders': {
    icon: CheckCircle2,
    borderHover: 'hover:border-emerald-400/40',
    valueColor: 'text-emerald-400',
    iconBox: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
  }
}

const getTheme = (id: string) => cardThemes[id] || cardThemes['kpi-revenue']
</script>

<template>
  <!-- =========================================================================
       KHỐI 1: BENCHO BENTO KPI GRID (6-3-3 BẤT ĐỐI XỨNG CÓ TRỌNG TÂM)
       ========================================================================= -->
  <section class="grid grid-cols-1 lg:grid-cols-12 gap-4">
    <div
      v-for="(kpi, index) in kpis"
      :key="kpi.id"
      class="relative overflow-hidden border p-5 rounded-lg transition-colors flex flex-col justify-between"
      :class="[
        index === 0
          ? 'lg:col-span-6 bg-gradient-to-br from-[#151923] via-[#11141c] to-[#0e1118] border-amber-400/25 shadow-[inset_0_1px_0_rgba(251,191,36,0.16)]'
          : 'lg:col-span-3 bg-[#11141c] border-[#222732] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]',
        getTheme(kpi.id).borderHover
      ]"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="space-y-2 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-[11px] text-slate-400 font-mono uppercase tracking-wider font-semibold">
              {{ kpi.label }}
            </span>
            <span
              v-if="kpi.changePercent"
              class="px-1.5 py-0.5 rounded border text-[10px] font-mono tabular-nums font-semibold"
              :class="getTheme(kpi.id).badgeClass"
            >
              {{ kpi.changePercent }}
            </span>
          </div>

          <div
            class="font-mono font-extrabold tracking-tight tabular-nums leading-none"
            :class="[
              index === 0 ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl',
              getTheme(kpi.id).valueColor
            ]"
          >
            {{ kpi.value }}
          </div>
        </div>

        <div
          class="w-10 h-10 rounded-lg border flex items-center justify-center shrink-0"
          :class="getTheme(kpi.id).iconBox"
        >
          <component :is="getTheme(kpi.id).icon" class="w-5 h-5" />
        </div>
      </div>

      <p
        v-if="kpi.subValue"
        class="text-[11px] text-slate-400 font-mono truncate mt-3 pt-2.5 border-t border-white/[0.05]"
        :title="kpi.subValue"
      >
        {{ kpi.subValue }}
      </p>
    </div>
  </section>
</template>
