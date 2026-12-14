<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  User as UserIcon,
  Mail,
  Shield,
  Save,
  Pencil,
  AlertCircle,
  Calendar,
  ShoppingBag,
  CreditCard,
  Settings,
  Lock,
  Unlock,
  Clock,
  X
} from 'lucide-vue-next'
import type { AdminUser, UserEditPayload, UserRole, UserStatus } from '../../types/admin'
import { formatDate, formatDateOnly, formatVND } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'
import { useAuthStore } from '../../stores/auth'

const localeStore = useLocaleStore()
const authStore = useAuthStore()

const props = withDefaults(
  defineProps<{
    user: AdminUser
    isEditing?: boolean
    isSaving?: boolean
  }>(),
  {
    isEditing: false,
    isSaving: false
  }
)

const emit = defineEmits<{
  (e: 'save', payload: UserEditPayload): void
  (e: 'update:isEditing', val: boolean): void
  (e: 'toggleEdit'): void
  (e: 'openBanModal'): void
}>()

const localIsEditing = ref(props.isEditing || false)

watch(() => props.isEditing, (val) => {
  if (val !== undefined) {
    localIsEditing.value = val
  }
})

const setEditing = (val: boolean) => {
  localIsEditing.value = val
  emit('update:isEditing', val)
}

const username = ref('')
const displayName = ref('')
const email = ref('')
const bio = ref('')
const role = ref<UserRole>('user')
const status = ref<UserStatus>('ACTIVE')
const note = ref('')
const errorMessage = ref('')
const confirmPromoteAdmin = ref(false)

const isSelf = computed(() => props.user?.id === authStore.user?.id)
const canBanTarget = computed(() => props.user?.role?.toLowerCase() !== 'admin' && !isSelf.value)
const isPromotingToAdmin = computed(
  () => props.user?.role?.toLowerCase() !== 'admin' && role.value === 'admin'
)

const isBanExpired = computed(() => {
  if (props.user?.status !== 'BANNED' || !props.user?.banInfo?.bannedUntil) return false
  const untilMs = new Date(props.user.banInfo.bannedUntil).getTime()
  return !isNaN(untilMs) && untilMs <= Date.now()
})

watch(() => props.user, (u) => {
  if (u) {
    username.value = u.username
    displayName.value = u.displayName || ''
    email.value = u.email
    bio.value = u.bio || ''
    role.value = u.role
    status.value = u.status
    note.value = u.banInfo?.note || ''
    confirmPromoteAdmin.value = false
    errorMessage.value = ''
  }
}, { immediate: true })

watch(role, () => {
  confirmPromoteAdmin.value = false
  errorMessage.value = ''
})

const handleCancel = () => {
  if (props.isSaving) return
  if (props.user) {
    username.value = props.user.username
    displayName.value = props.user.displayName || ''
    email.value = props.user.email
    bio.value = props.user.bio || ''
    role.value = props.user.role
    status.value = props.user.status
    note.value = props.user.banInfo?.note || ''
  }
  confirmPromoteAdmin.value = false
  errorMessage.value = ''
  setEditing(false)
}

const handleSubmit = () => {
  if (props.isSaving) return
  if (isPromotingToAdmin.value && !confirmPromoteAdmin.value) {
    errorMessage.value = localeStore.t(
      'Vui lòng tích xác nhận trước khi nâng quyền tài khoản này lên Quản trị viên (Admin).',
      'Please check the confirmation box before promoting this account to Administrator.'
    )
    return
  }
  errorMessage.value = ''
  emit('save', {
    userId: props.user.id,
    username: username.value.trim(),
    displayName: displayName.value.trim() || undefined,
    email: email.value.trim(),
    bio: bio.value.trim() || undefined,
    role: role.value,
    status: status.value,
    note: note.value.trim() || undefined
  })
}
</script>

<template>
  <!-- =========================================================================
       BOX GỘP: HỒ SƠ KHẢO SÁT VIÊN // UNIFIED USER PROFILE CARD
       ========================================================================= -->
  <div class="w-full h-full bg-[#11141c] border border-[#222732] rounded-xl shadow-xl overflow-hidden font-sans flex flex-col justify-between">
    <!-- Titlebar Dossier: Chứa Title + Cụm Buttons Hành Động (Sửa & Khóa) -->
    <div class="bg-[#161a24] border-b border-[#222732] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 select-none shrink-0">
      <div class="flex items-center gap-2.5 text-white text-xs font-bold font-mono">
        <UserIcon class="w-4 h-4 text-amber-400" />
        <span class="tracking-wide">{{ localeStore.t('HỒ SƠ USER', 'USER PROFILE') }}</span>
        <span class="text-slate-500">•</span>
        <span class="text-amber-300 font-mono">ID: {{ user.id }}</span>
      </div>

      <!-- Cụm Buttons: Sửa Thông Tin & Khóa Tài Khoản -->
      <div class="flex items-center gap-2.5">
        <button
          type="button"
          @click="localIsEditing ? handleCancel() : setEditing(true)"
          class="flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer shadow-sm"
          :class="localIsEditing ? 'bg-slate-700 hover:bg-slate-600 text-white border border-slate-600' : 'bg-amber-400 hover:bg-amber-500 text-black'"
        >
          <X v-if="localIsEditing" class="w-3.5 h-3.5" />
          <Pencil v-else class="w-3.5 h-3.5" />
          <span>{{ localIsEditing ? localeStore.t('Đóng Sửa', 'Close Edit') : localeStore.t('Sửa Thông Tin', 'Edit Profile') }}</span>
        </button>

        <button
          v-if="canBanTarget"
          type="button"
          @click="emit('openBanModal')"
          class="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer"
          :class="user.status === 'BANNED' ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30'"
        >
          <Unlock v-if="user.status === 'BANNED'" class="w-3.5 h-3.5" />
          <Lock v-else class="w-3.5 h-3.5" />
          <span>{{ user.status === 'BANNED' ? localeStore.t('Mở Khóa Tài Khoản', 'Unban Account') : localeStore.t('Khóa Tài Khoản', 'Ban Account') }}</span>
        </button>
      </div>
    </div>

    <!-- Nội Dung Box Gộp -->
    <div class="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
      <!-- Thông Báo Lỗi Validation -->
      <div
        v-if="errorMessage"
        class="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-300 flex items-center gap-2"
      >
        <AlertCircle class="w-4 h-4 text-rose-400 shrink-0" />
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Cảnh báo lệnh khóa đã hết hạn tự động chờ lần đăng nhập tới -->
      <div
        v-if="isBanExpired"
        class="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-200 flex items-center gap-2"
      >
        <Clock class="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          {{ localeStore.t(
            'Lệnh khóa tạm thời của tài khoản này đã hết hạn. Hệ thống sẽ tự động kích hoạt lại khi người dùng đăng nhập hoặc Admin bấm Mở khóa.',
            'This account\'s temporary ban has expired. It will automatically reactivate on next login or when an Admin unbans it.'
          ) }}
        </span>
      </div>

      <!-- =====================================================================
           CHẾ ĐỘ 1: CHẾ ĐỘ XEM HỒ SƠ (VIEW MODE)
           ===================================================================== -->
      <div v-if="!localIsEditing" class="flex-1 flex flex-col justify-between gap-5">
        <!-- Cụm Avatar & Thông Tin Định Danh Của Người Chơi -->
        <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <!-- Avatar Icon Box -->
          <div
            class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center font-extrabold text-2xl shrink-0 select-none shadow-md"
            :class="user.role === 'admin' ? 'bg-amber-400/20 text-amber-300 border-2 border-amber-400/50' : 'bg-[#181d28] text-slate-200 border-2 border-[#2b3345]'"
          >
            {{ (user.username || '??').slice(0, 2).toUpperCase() }}
          </div>

          <!-- Tên, Badges, Bio & 2 cột thông tin giống Profile chính -->
          <div class="space-y-2 flex-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                {{ user.displayName || user.username }}
              </h1>

              <span
                class="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider"
                :class="user.role === 'admin' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-slate-800 text-slate-300'"
              >
                {{ user.role === 'admin' ? localeStore.t('QUẢN TRỊ VIÊN', 'ADMIN') : localeStore.t('NGƯỜI DÙNG', 'USER') }}
              </span>

              <span
                class="px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1.5"
                :class="{
                  'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20': user.status === 'ACTIVE',
                  'bg-rose-500/10 text-rose-400 border border-rose-500/20': user.status === 'BANNED',
                  'bg-amber-500/10 text-amber-400 border border-amber-500/20': user.status === 'PENDING'
                }"
              >
                <span
                  class="w-1.5 h-1.5 rounded-full"
                  :class="user.status === 'ACTIVE' ? 'bg-emerald-400' : user.status === 'BANNED' ? 'bg-rose-400' : 'bg-amber-400'"
                ></span>
                <span>{{ user.status === 'ACTIVE' ? localeStore.t('Đang hoạt động', 'Active') : user.status === 'BANNED' ? localeStore.t('Đang bị khóa', 'Banned') : localeStore.t('Chờ xác thực', 'Pending') }}</span>
              </span>

              <span
                v-if="user.isWebOnline"
                class="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
              >
                WEB ONLINE
              </span>
              <span
                v-if="user.isGameOnline"
                class="px-2 py-0.5 rounded text-[10px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30"
              >
                GAME ONLINE
              </span>
            </div>

            <!-- Lời Nhắn Sinh Tồn (Bio) -->
            <p v-if="user.bio" class="text-xs text-slate-300 font-mono italic leading-relaxed">
              "{{ user.bio }}"
            </p>

            <!-- 4 thông tin chia 2 cột dưới Bio (giống Profile chính) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-1.5 pt-1 text-xs font-mono text-slate-300">
              <div class="space-y-1.5">
                <div class="flex items-center gap-1.5">
                  <Calendar class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span class="text-slate-400">{{ localeStore.t('Ngày gia nhập:', 'Joined:') }}</span>
                  <strong class="text-white">{{ formatDateOnly(user.createdAt || user.joinedDate) }}</strong>
                </div>
                <div class="flex items-center gap-1.5">
                  <Mail class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span class="text-slate-400">Email:</span>
                  <strong class="text-slate-200 truncate">{{ user.email }}</strong>
                </div>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center gap-1.5">
                  <ShoppingBag class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span class="text-slate-400">{{ localeStore.t('Skin sở hữu:', 'Owned skins:') }}</span>
                  <strong class="text-amber-300">{{ user.ownedItemKeys?.length || 0 }} {{ localeStore.t('vật phẩm', 'items') }}</strong>
                </div>
                <div class="flex items-center gap-1.5">
                  <CreditCard class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span class="text-slate-400">{{ localeStore.t('Tổng chi tiêu:', 'Total spent:') }}</span>
                  <strong class="text-emerald-400">{{ formatVND(user.totalSpent || 0) }}</strong>
                </div>
                <div v-if="user.lastLogin" class="flex items-center gap-1.5">
                  <Clock class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span class="text-slate-400">{{ localeStore.t('Đăng nhập cuối:', 'Last login:') }}</span>
                  <strong class="text-slate-200">{{ formatDate(user.lastLogin) }}</strong>
                </div>
              </div>
            </div>

            <!-- Thông tin Ban nếu tài khoản đang bị khóa -->
            <div v-if="user.status === 'BANNED' && user.banInfo" class="mt-2 p-2.5 bg-rose-500/10 border border-rose-500/20 rounded text-xs font-mono text-rose-200 space-y-1">
              <div>
                <span class="text-rose-400 font-bold">{{ localeStore.t('Lý do khóa:', 'Ban reason:') }}</span>
                {{ user.banInfo.reason }}
              </div>
              <div v-if="user.banInfo.bannedUntil">
                <span class="text-rose-400 font-bold">{{ localeStore.t('Hết hạn khóa:', 'Banned until:') }}</span>
                {{ formatDate(user.banInfo.bannedUntil) }}
              </div>
              <div v-else>
                <span class="text-rose-400 font-bold">{{ localeStore.t('Thời hạn:', 'Duration:') }}</span>
                {{ localeStore.t('Vĩnh viễn', 'Permanent') }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- =====================================================================
           CHẾ ĐỘ 2: FORM CHỈNH SỬA HỒ SƠ (EDIT MODE - TƯƠNG TỰ PROFILE EDIT)
           ===================================================================== -->
      <form v-else @submit.prevent="handleSubmit" class="flex-1 flex flex-col justify-between gap-5">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <!-- 1. Username / Callsign (Read-only theo BE contract) -->
          <div class="space-y-1.5">
            <label class="block text-slate-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <UserIcon class="w-3.5 h-3.5 text-amber-400" />
              <span>{{ localeStore.t('TÊN ĐĂNG NHẬP / CALLSIGN (CHỈ ĐỌC):', 'USERNAME / CALLSIGN (READ-ONLY):') }}</span>
            </label>
            <input
              v-model="username"
              type="text"
              disabled
              class="w-full bg-[#0c0e14]/70 border border-[#262e40] rounded-lg px-3.5 py-2 text-slate-400 outline-none cursor-not-allowed"
            />
          </div>

          <!-- 2. Display Name -->
          <div class="space-y-1.5">
            <label class="block text-slate-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Settings class="w-3.5 h-3.5 text-amber-400" />
              <span>{{ localeStore.t('TÊN HIỂN THỊ (DISPLAY NAME):', 'DISPLAY NAME:') }}</span>
            </label>
            <input
              v-model="displayName"
              type="text"
              class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-amber-400 rounded-lg px-3.5 py-2 text-white outline-none transition"
              :placeholder="localeStore.t('Ví dụ: Alex K. - Tiền Tuyến Level 0', 'e.g. Alex K. - Level 0 Frontline')"
            />
          </div>

          <!-- 3. Email Liên Kết (Read-only theo BE contract) -->
          <div class="space-y-1.5">
            <label class="block text-slate-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Mail class="w-3.5 h-3.5 text-amber-400" />
              <span>{{ localeStore.t('ĐỊA CHỈ EMAIL LIÊN HỆ (CHỈ ĐỌC):', 'CONTACT EMAIL (READ-ONLY):') }}</span>
            </label>
            <input
              v-model="email"
              type="email"
              disabled
              class="w-full bg-[#0c0e14]/70 border border-[#262e40] rounded-lg px-3.5 py-2 text-slate-400 outline-none cursor-not-allowed"
            />
          </div>

          <!-- 4. Phân Quyền (Role) -->
          <div class="space-y-1.5">
            <label class="block text-slate-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Shield class="w-3.5 h-3.5 text-amber-400" />
              <span>{{ localeStore.t('PHÂN QUYỀN HỆ THỐNG:', 'SYSTEM ROLE:') }}</span>
            </label>
            <select
              v-model="role"
              :disabled="user.role?.toLowerCase() === 'admin' || isSelf"
              class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-amber-400 rounded-lg px-3.5 py-2 text-white outline-none cursor-pointer disabled:opacity-50"
            >
              <option value="user" class="bg-[#11141c] text-white">{{ localeStore.t('Người Dùng Thông Thường (User)', 'Standard User (User)') }}</option>
              <option value="admin" class="bg-[#11141c] text-white">{{ localeStore.t('Quản Trị Viên (Admin)', 'Administrator (Admin)') }}</option>
            </select>
          </div>

          <!-- 5. Lời Nhắn Sinh Tồn (Bio) -->
          <div class="space-y-1.5 md:col-span-2">
            <label class="block text-slate-300 font-bold uppercase tracking-wider">
              {{ localeStore.t('LỜI NHẮN SINH TỒN (OPERATOR BIO / PROTOCOL NOTE):', 'OPERATOR BIO / PROTOCOL NOTE:') }}
            </label>
            <textarea
              v-model="bio"
              rows="2"
              :disabled="isSaving"
              class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-amber-400 rounded-lg p-3 text-white placeholder-slate-500 outline-none resize-none font-mono disabled:opacity-50"
              :placeholder="localeStore.t('Lời giới thiệu người dùng...', 'User bio...')"
            ></textarea>
          </div>

          <!-- Cảnh báo khi nâng quyền user -> admin -->
          <label
            v-if="isPromotingToAdmin"
            class="md:col-span-2 p-3 bg-amber-500/10 border border-amber-500/40 rounded-lg text-xs text-amber-200 flex items-start gap-2 cursor-pointer"
          >
            <input
              v-model="confirmPromoteAdmin"
              type="checkbox"
              :disabled="isSaving"
              class="mt-0.5 accent-amber-400"
            />
            <span>
              {{
                localeStore.t(
                  'CẢNH BÁO PHÂN QUYỀN: Tôi xác nhận muốn cấp toàn quyền Quản trị viên (Admin) cho tài khoản này.',
                  'PRIVILEGE WARNING: I confirm I want to grant full Administrator privileges to this account.'
                )
              }}
            </span>
          </label>
        </div>

        <!-- Nút Hành Động -->
        <div class="pt-3 border-t border-[#1f2533] flex items-center justify-end gap-3 font-sans">
          <button
            type="button"
            :disabled="isSaving"
            @click="handleCancel"
            class="px-4 py-2 bg-[#181d28] hover:bg-[#222732] border border-[#262e40] text-slate-300 text-xs font-semibold rounded-lg transition cursor-pointer disabled:opacity-50"
          >
            {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
          </button>
          <button
            type="submit"
            :disabled="isSaving"
            class="flex items-center gap-2 px-5 py-2.5 bg-amber-400 hover:bg-amber-500 text-black text-xs font-bold rounded-lg transition cursor-pointer shadow-md disabled:opacity-50"
          >
            <Save class="w-4 h-4" />
            <span>{{ isSaving ? localeStore.t('Đang lưu...', 'Saving...') : localeStore.t('Lưu Thay Đổi Hồ Sơ', 'Save Profile Changes') }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

