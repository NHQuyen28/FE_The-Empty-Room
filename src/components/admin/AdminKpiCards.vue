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
  subtitleColor: string
}> = {
  'kpi-revenue': {
    icon: Wallet,
    borderHover: 'hover:border-amber-500/40',
    valueColor: 'text-amber-300',
    iconBox: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    subtitleColor: 'text-amber-400/80'
  },
  'kpi-users': {
    icon: Users,
    borderHover: 'hover:border-sky-500/40',
    valueColor: 'text-sky-300',
    iconBox: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    subtitleColor: 'text-sky-400/80'
  },
  'kpi-orders': {
    icon: CheckCircle2,
    borderHover: 'hover:border-emerald-500/40',
    valueColor: 'text-emerald-400',
    iconBox: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    subtitleColor: 'text-emerald-400/80'
  }
}

const getTheme = (id: string) => cardThemes[id] || cardThemes['kpi-revenue']
</script>

<template>
  <!-- =========================================================================
       KHỐI 1: 3 THẺ KPI CHÍNH
       ========================================================================= -->
  <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <div
      v-for="kpi in kpis"
      :key="kpi.id"
      class="bg-[#11141c] border border-[#222732] p-5 rounded-lg shadow-lg shadow-black/40 transition-colors flex flex-col justify-between"
      :class="getTheme(kpi.id).borderHover"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="space-y-1.5 min-w-0">
          <span class="text-xs text-slate-400 font-mono uppercase tracking-wider block">
            {{ kpi.label }}
          </span>
          <div class="text-2xl sm:text-3xl font-extrabold tracking-tight" :class="getTheme(kpi.id).valueColor">
            {{ kpi.value }}
          </div>
          <p v-if="kpi.subValue" class="text-[11px] text-slate-400 font-mono truncate" :title="kpi.subValue">
            {{ kpi.subValue }}
          </p>
        </div>

        <div
          class="w-11 h-11 rounded-lg border flex items-center justify-center shrink-0"
          :class="getTheme(kpi.id).iconBox"
        >
          <component :is="getTheme(kpi.id).icon" class="w-5 h-5" />
        </div>
      </div>
    </div>
  </section>
</template>
