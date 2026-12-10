<script setup lang="ts">
import {
  CreditCard,
  ShoppingBag,
  Package,
  Lock,
  Unlock
} from 'lucide-vue-next'
import type { AdminUser } from '../../types/admin'
import { formatVND } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

defineProps<{
  user: AdminUser
}>()

const emit = defineEmits<{
  (e: 'openBanModal'): void
}>()

const localeStore = useLocaleStore()
</script>

<template>
  <!-- =========================================================================
       SIDEBAR: 4 BOX TRẠNG THÁI XẾP HÀNG DỌC (BÊN PHẢI USER INFO, CÂN BẰNG CHIỀU CAO)
       ========================================================================= -->
  <aside class="w-full h-full flex flex-col justify-between gap-3.5 font-sans">
    <!-- Card 1: Tổng Chi Tiêu -->
    <div class="bg-[#11141c] border border-[#222732] p-4 rounded-xl flex-1 flex items-center justify-between shadow-lg">
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium">{{ localeStore.t('Tổng Chi Tiêu', 'Total Spent') }}</span>
        <div class="text-xl sm:text-2xl font-extrabold text-amber-400">
          {{ formatVND(user.totalSpent || 0) }}
        </div>
        <span class="text-[11px] text-slate-500 block">{{ localeStore.t('Thanh toán thành công', 'Successful payments') }}</span>
      </div>
      <div class="w-11 h-11 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/20">
        <CreditCard class="w-5 h-5" />
      </div>
    </div>

    <!-- Card 2: Đơn Hàng Đã Mua -->
    <div class="bg-[#11141c] border border-[#222732] p-4 rounded-xl flex-1 flex items-center justify-between shadow-lg">
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium">{{ localeStore.t('Đơn Hàng Đã Mua', 'Purchased Orders') }}</span>
        <div class="text-xl sm:text-2xl font-extrabold text-white">
          {{ user.orderCount || 0 }} {{ localeStore.t('đơn', 'orders') }}
        </div>
        <span class="text-[11px] text-slate-500 block">{{ localeStore.t('Giao dịch hoàn tất', 'Completed transactions') }}</span>
      </div>
      <div class="w-11 h-11 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/20">
        <ShoppingBag class="w-5 h-5" />
      </div>
    </div>

    <!-- Card 3: Kho Vật Phẩm -->
    <div class="bg-[#11141c] border border-[#222732] p-4 rounded-xl flex-1 flex items-center justify-between shadow-lg">
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium">{{ localeStore.t('Kho Vật Phẩm', 'Inventory') }}</span>
        <div class="text-xl sm:text-2xl font-extrabold text-emerald-400">
          {{ (user.ownedItemKeys || []).length }} {{ localeStore.t('món', 'items') }}
        </div>
        <span class="text-[11px] text-slate-500 block">{{ localeStore.t('Trang phục & Phụ kiện', 'Outfits & Accessories') }}</span>
      </div>
      <div class="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
        <Package class="w-5 h-5" />
      </div>
    </div>

    <!-- Card 4: Trạng Thái An Ninh (Clickable để mở Modal Ban/Unban) -->
    <div
      @click="user.role?.toLowerCase() !== 'admin' ? emit('openBanModal') : null"
      class="bg-[#11141c] border border-[#222732] p-4 rounded-xl flex-1 flex items-center justify-between shadow-lg transition hover:border-slate-500"
      :class="user.role?.toLowerCase() !== 'admin' ? 'cursor-pointer' : ''"
      :title="user.role?.toLowerCase() !== 'admin' ? localeStore.t('Bấm để quản lý án phạt hoặc mở khóa', 'Click to manage ban or unban') : ''"
    >
      <div class="space-y-1">
        <span class="text-xs text-slate-400 font-medium">{{ localeStore.t('Trạng Thái An Ninh', 'Security Status') }}</span>
        <div
          class="text-xl sm:text-2xl font-extrabold"
          :class="user.status === 'ACTIVE' ? 'text-emerald-400' : user.status === 'BANNED' ? 'text-rose-400' : 'text-amber-400'"
        >
          {{ user.status }}
        </div>
        <span class="text-[11px] text-slate-500 block">
          {{ user.status === 'BANNED' ? localeStore.t('Đang áp dụng án phạt', 'Currently banned') : localeStore.t('An toàn / Không vi phạm', 'Safe / No violations') }}
        </span>
      </div>
      <div
        class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
        :class="user.status === 'BANNED' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'"
      >
        <Lock v-if="user.status === 'BANNED'" class="w-5 h-5" />
        <Unlock v-else class="w-5 h-5" />
      </div>
    </div>
  </aside>
</template>

