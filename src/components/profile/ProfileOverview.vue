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

    <!-- Overview Card Chính -->
    <div class="p-6 sm:p-8">
      <div class="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        <!-- Cụm Avatar & Thông tin định danh -->
        <div class="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <!-- Avatar Khảo sát viên phong cách Retro -->
          <div class="w-24 h-24 sm:w-28 sm:h-28 border-2 border-backrooms-yellow bg-backrooms-dark flex flex-col items-center justify-center p-2 text-center text-backrooms-yellow shrink-0 relative shadow-2xl">
            <User class="w-12 h-12 mb-1 text-backrooms-yellow" />
            <span class="text-[9px] font-mono leading-tight uppercase font-bold tracking-widest text-backrooms-fluorescent">OPERATIVE</span>
            <div class="absolute -top-1 -right-1 px-1.5 py-0.2 bg-backrooms-rec text-white text-[8px] font-mono font-bold tracking-widest">
              REC
            </div>
          </div>

          <!-- Tên, Bio & Thông tin tóm tắt đặt gọn dưới Bio -->
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <h1 class="text-2xl sm:text-3xl font-bold font-classic text-white tracking-wider">
                {{ user.displayName || user.username }}
              </h1>
              <span 
                class="px-2 py-0.5 text-[10px] font-bold font-mono border uppercase"
                :class="user.status === 'BANNED' ? 'border-red-500 bg-red-950/60 text-red-300' : 'border-emerald-500 bg-emerald-950/60 text-emerald-300'"
              >
                {{ user.status }}
              </span>
            </div>

            <p v-if="user.bio" class="text-xs sm:text-sm text-gray-300 font-mono italic max-w-xl leading-relaxed">
              "{{ user.bio }}"
            </p>

            <!-- 4 thông tin chia 2 cột dưới Bio -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-16 lg:gap-x-24 gap-y-2 pt-1 text-xs font-mono text-gray-300">
              <!-- Cột trái: Ngày gia nhập & Email -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-center sm:justify-start gap-1.5">
                  <Calendar class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
                  <span class="text-gray-400">{{ localeStore.t('Ngày gia nhập:', 'Joined:') }}</span>
                  <strong class="text-white">{{ joinedDateText }}</strong>
                </div>

                <div class="flex items-center justify-center sm:justify-start gap-1.5">
                  <Mail class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
                  <span class="text-gray-400">Email:</span>
                  <strong class="text-gray-200">{{ user.email }}</strong>
                </div>
              </div>

              <!-- Cột phải: Skin sở hữu & Tổng chi tiêu -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-center sm:justify-start gap-1.5">
                  <ShoppingBag class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
                  <span class="text-gray-400">{{ localeStore.t('Skin sở hữu:', 'Owned skins:') }}</span>
                  <strong class="text-backrooms-yellow">{{ ownedSkinsCount }} {{ localeStore.t('vật phẩm', 'items') }}</strong>
                </div>

                <div class="flex items-center justify-center sm:justify-start gap-1.5">
                  <CreditCard class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
                  <span class="text-gray-400">{{ localeStore.t('Tổng chi tiêu:', 'Total spent:') }}</span>
                  <strong class="text-emerald-400">{{ totalSpentText }}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Cột Phải: Các nút hành động Hồ sơ -->
        <div class="shrink-0 flex flex-wrap items-center gap-2.5">
          <!-- Nút Admin Console (Chỉ hiển thị cho tài khoản Quản trị) -->
          <RouterLink 
            v-if="user.role?.toLowerCase() === 'admin'"
            to="/admin/dashboard"
            class="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold font-mono text-xs uppercase tracking-wider transition cursor-pointer shadow-xl flex items-center gap-2 border border-amber-400"
          >
            <ShieldCheck class="w-4 h-4 text-black" />
            <span>{{ localeStore.t('Về trang admin', 'Admin Console') }}</span>
          </RouterLink>

          <!-- Nút Quản Lý Hồ Sơ -->
          <RouterLink 
            to="/profile/edit"
            class="px-5 py-2.5 bg-backrooms-yellow hover:bg-white text-black font-bold font-mono text-xs uppercase tracking-wider transition cursor-pointer shadow-xl flex items-center gap-2 border border-backrooms-yellow"
          >
            <Settings class="w-4 h-4 text-black" />
            <span>{{ localeStore.t('QUẢN LÝ HỒ SƠ', 'MANAGE PROFILE') }}</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
