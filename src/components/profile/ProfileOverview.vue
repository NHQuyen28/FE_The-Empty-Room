<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { User, LogOut, Settings, ShieldCheck, Calendar, Mail, ShoppingBag, CreditCard } from 'lucide-vue-next'
import type { AuthUser } from '../../types/auth'
import { formatDateOnly, formatVND } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps<{
  user: AuthUser
}>()

const emit = defineEmits<{
  (e: 'logout'): void
}>()

const joinedDateText = computed(() => {
  return formatDateOnly(props.user.createdAt || props.user.joinedDate)
})

const totalSpentText = computed(() => {
  return formatVND(props.user.totalSpent || 0)
})

const ownedSkinsCount = computed(() => {
  return props.user.ownedItemKeys?.length || 0
})
</script>

<template>
  <div class="border-b-2 border-backrooms-border bg-black/40 font-terminal">
    <!-- Titlebar Cửa sổ Profile -->
    <div class="bg-gradient-to-r from-backrooms-carpet via-backrooms-surface-light to-backrooms-carpet px-4 py-2.5 border-b border-backrooms-border flex items-center justify-between text-xs font-bold text-backrooms-yellow select-none">
      <div class="flex items-center gap-2">
        <User class="w-4 h-4 text-backrooms-rec" />
        <span>{{ localeStore.t('HỒ SƠ KHẢO SÁT VIÊN', 'OPERATIVE PROFILE') }}</span>
      </div>

      <!-- Nút Đăng xuất dạng icon logo tinh gọn (Không dùng box đỏ) -->
      <button 
        @click="emit('logout')"
        class="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-400 font-mono transition cursor-pointer py-0.5 px-2 rounded-none hover:bg-white/5"
        :title="localeStore.t('Đăng xuất khỏi hệ thống', 'Log out')"
      >
        <LogOut class="w-3.5 h-3.5 text-red-500" />
        <span>{{ localeStore.t('ĐĂNG XUẤT', 'LOGOUT') }}</span>
      </button>
    </div>

    <!-- Overview Bento Chính (Bencho Asymmetric Grid: Identity 7/12 + Metrics Bento 5/12) -->
    <div class="p-5 sm:p-7">
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <!-- Bento Ô Chính (7/12): Avatar, Tên, Bio & Nút hành động -->
        <div class="xl:col-span-7 border border-backrooms-border bg-backrooms-dark/90 p-5 flex flex-col justify-between gap-5">
          <div class="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <!-- Avatar Khảo sát viên phong cách Retro -->
            <div class="w-24 h-24 sm:w-28 sm:h-28 border border-backrooms-yellow/80 bg-black/70 flex flex-col items-center justify-center p-2 text-center text-backrooms-yellow shrink-0 relative shadow-xl">
              <User class="w-11 h-11 mb-1 text-backrooms-yellow" />
              <span class="text-[9px] font-mono leading-tight uppercase font-bold tracking-widest text-backrooms-fluorescent">OPERATIVE</span>
              <div class="absolute -top-1 -right-1 px-1.5 py-0.2 bg-backrooms-rec text-white text-[8px] font-mono font-bold tracking-widest">
                REC
              </div>
            </div>

            <!-- Tên & Bio -->
            <div class="space-y-2.5 min-w-0 flex-1">
              <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <h1 class="text-2xl sm:text-3xl font-bold font-classic text-white tracking-wider truncate">
                  {{ user.displayName || user.username }}
                </h1>
                <span 
                  class="px-2 py-0.5 text-[10px] font-bold font-mono border uppercase"
                  :class="user.status === 'BANNED' ? 'border-red-500 bg-red-950/60 text-red-300' : 'border-emerald-500/70 bg-emerald-950/50 text-emerald-300'"
                >
                  {{ user.status }}
                </span>
              </div>

              <div class="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-mono text-gray-400">
                <Mail class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
                <span class="truncate">{{ user.email }}</span>
              </div>

              <p v-if="user.bio" class="text-xs sm:text-sm text-gray-300 font-mono italic leading-relaxed border-l-2 border-backrooms-yellow/40 pl-3 text-left">
                "{{ user.bio }}"
              </p>
            </div>
          </div>

          <!-- Cụm nút hành động Hồ sơ -->
          <div class="pt-4 border-t border-backrooms-border/70 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <RouterLink 
              v-if="user.role?.toLowerCase() === 'admin'"
              to="/admin/dashboard"
              class="tactile-btn px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold font-mono text-xs uppercase tracking-wider cursor-pointer shadow flex items-center gap-2 border border-amber-400"
            >
              <ShieldCheck class="w-4 h-4 text-black" />
              <span>{{ localeStore.t('Về trang admin', 'Admin Console') }}</span>
            </RouterLink>

            <RouterLink 
              to="/profile/edit"
              class="tactile-btn px-5 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold font-mono text-xs uppercase tracking-wider cursor-pointer shadow flex items-center gap-2 border border-backrooms-yellow"
            >
              <Settings class="w-4 h-4 text-black" />
              <span>{{ localeStore.t('QUẢN LÝ HỒ SƠ', 'MANAGE PROFILE') }}</span>
            </RouterLink>
          </div>
        </div>

        <!-- Bento Cụm Metric Phụ (5/12): 1 Ô Tổng Chi Tiêu nổi bật + 2 Ô Skin & Ngày gia nhập -->
        <div class="xl:col-span-5 grid grid-cols-2 gap-3.5">
          <!-- Primary Metric Tile: Tổng chi tiêu (span 2) -->
          <div class="col-span-2 border border-backrooms-yellow/35 bg-black/55 p-4 flex items-center justify-between gap-3">
            <div class="space-y-1 min-w-0">
              <div class="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-gray-400">
                <CreditCard class="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{{ localeStore.t('TỔNG CHI TIÊU', 'TOTAL SPENT') }}</span>
              </div>
              <div class="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-emerald-400 tracking-tight">
                {{ totalSpentText }}
              </div>
            </div>
            <div class="w-10 h-10 border border-emerald-500/30 bg-emerald-950/40 text-emerald-400 flex items-center justify-center shrink-0">
              <CreditCard class="w-5 h-5" />
            </div>
          </div>

          <!-- Secondary Tile 1: Skin sở hữu -->
          <div class="border border-backrooms-border bg-black/45 p-4 flex flex-col justify-between gap-2">
            <div class="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-gray-400">
              <ShoppingBag class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
              <span class="truncate">{{ localeStore.t('SKIN SỞ HỮU', 'OWNED SKINS') }}</span>
            </div>
            <div class="flex items-baseline gap-1.5 font-mono">
              <span class="text-2xl font-extrabold tabular-nums text-backrooms-yellow">{{ ownedSkinsCount }}</span>
              <span class="text-[11px] text-gray-400">{{ localeStore.t('vật phẩm', 'items') }}</span>
            </div>
          </div>

          <!-- Secondary Tile 2: Ngày gia nhập -->
          <div class="border border-backrooms-border bg-black/45 p-4 flex flex-col justify-between gap-2">
            <div class="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-gray-400">
              <Calendar class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
              <span class="truncate">{{ localeStore.t('NGÀY GIA NHẬP', 'JOINED DATE') }}</span>
            </div>
            <div class="text-sm sm:text-base font-bold font-mono tabular-nums text-white truncate">
              {{ joinedDateText }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
