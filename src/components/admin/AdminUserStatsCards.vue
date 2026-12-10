<script setup lang="ts">
import { Users, UserCheck, ShieldAlert, CreditCard } from 'lucide-vue-next'
import type { UserStatsSummary } from '../../types/admin'
import { useLocaleStore } from '../../stores/locale'

defineProps<{
  stats: UserStatsSummary
}>()

const localeStore = useLocaleStore()
</script>

<template>
  <!-- =========================================================================
       SECTION: 4 THẺ THỐNG KÊ NGƯỜI DÙNG (USER STATS CARDS)
       ========================================================================= -->
  <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <!-- Card 1: Tổng người dùng -->
    <div class="bg-[#11141c] border border-[#222732] p-4 rounded-lg shadow-sm hover:border-slate-600 transition flex items-center justify-between">
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium uppercase tracking-wider">{{ localeStore.t('Tổng Tài Khoản', 'Total Accounts') }}</span>
        <div class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {{ stats.totalUsers }}
        </div>
        <span class="text-[11px] text-slate-500">{{ localeStore.t('Toàn bộ hồ sơ trên hệ thống', 'All profiles on the system') }}</span>
      </div>
      <div class="w-12 h-12 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center shrink-0">
        <Users class="w-6 h-6" />
      </div>
    </div>

    <!-- Card 2: Đang hoạt động -->
    <div class="bg-[#11141c] border border-[#222732] p-4 rounded-lg shadow-sm hover:border-slate-600 transition flex items-center justify-between">
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium uppercase tracking-wider">{{ localeStore.t('Đang Hoạt Động', 'Active') }}</span>
        <div class="text-2xl sm:text-3xl font-extrabold text-emerald-400 tracking-tight">
          {{ stats.activeUsers }}
        </div>
        <span class="text-[11px] text-emerald-500/80">{{ localeStore.t('Tài khoản bình thường', 'Normal accounts') }}</span>
      </div>
      <div class="w-12 h-12 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
        <UserCheck class="w-6 h-6" />
      </div>
    </div>

    <!-- Card 3: User đã nạp tiền -->
    <div class="bg-[#11141c] border border-[#222732] p-4 rounded-lg shadow-sm hover:border-slate-600 transition flex items-center justify-between">
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium uppercase tracking-wider">{{ localeStore.t('User Đã Nạp Tiền', 'Paying Users') }}</span>
        <div class="text-2xl sm:text-3xl font-extrabold text-amber-400 tracking-tight">
          {{ stats.payingUsers }}
        </div>
        <span class="text-[11px] text-amber-500/80">{{ localeStore.t('Có giao dịch phát sinh', 'With completed purchases') }}</span>
      </div>
      <div class="w-12 h-12 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
        <CreditCard class="w-6 h-6" />
      </div>
    </div>

    <!-- Card 4: Tài khoản bị khóa -->
    <div class="bg-[#11141c] border border-[#222732] p-4 rounded-lg shadow-sm hover:border-slate-600 transition flex items-center justify-between">
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium uppercase tracking-wider">{{ localeStore.t('Tài Khoản Bị Khóa', 'Banned Accounts') }}</span>
        <div class="text-2xl sm:text-3xl font-extrabold text-rose-400 tracking-tight">
          {{ stats.bannedUsers }}
        </div>
        <span class="text-[11px] text-rose-500/80">{{ localeStore.t('Vi phạm quy tắc / Gian lận', 'Rule violation / Fraud') }}</span>
      </div>
      <div class="w-12 h-12 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
        <ShieldAlert class="w-6 h-6" />
      </div>
    </div>
  </section>
</template>

