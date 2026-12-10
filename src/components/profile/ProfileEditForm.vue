<script setup lang="ts">
import { ref, watch } from 'vue'
import { Lock, Key, Save } from 'lucide-vue-next'
import type { AuthUser } from '../../types/auth'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'

const props = defineProps<{
  user: AuthUser
}>()

const emit = defineEmits<{
  (e: 'open-password-modal'): void
  (e: 'saved', message: string): void
  (e: 'error', message: string): void
}>()

const authStore = useAuthStore()
const localeStore = useLocaleStore()

const editForm = ref({
  username: props.user.username,
  displayName: props.user.displayName || '',
  bio: props.user.bio || ''
})

watch(() => props.user, (newUser) => {
  editForm.value.username = newUser.username
  editForm.value.displayName = newUser.displayName || ''
  editForm.value.bio = newUser.bio || ''
}, { deep: true })

const isSavingProfile = ref(false)

const handleSaveProfile = async () => {
  isSavingProfile.value = true
  try {
    await authStore.updateProfile({
      displayName: editForm.value.displayName.trim(),
      bio: editForm.value.bio.trim()
    })
    await authStore.fetchProfile()
    emit('saved', localeStore.t('Cập nhật thông tin hồ sơ thành công!', 'Profile updated successfully!'))
  } catch (err: any) {
    emit('error', err?.message || localeStore.t('Không thể cập nhật hồ sơ. Vui lòng thử lại.', 'Unable to update profile. Please try again.'))
  } finally {
    isSavingProfile.value = false
  }
}
</script>

<template>
  <div class="p-6 space-y-6">
    <form @submit.prevent="handleSaveProfile" class="space-y-5">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs font-mono">
        <!-- Username (Cố định theo tài khoản) -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="block text-gray-400 font-bold uppercase tracking-wider">
              {{ localeStore.t('TÊN ĐĂNG NHẬP:', 'USERNAME:') }}
            </label>
            <span class="text-[9px] font-mono text-gray-400 flex items-center gap-1">
              <Lock class="w-2.5 h-2.5 text-gray-500" /> {{ localeStore.t('CỐ ĐỊNH', 'LOCKED') }}
            </span>
          </div>
          <input 
            :value="user.username"
            type="text"
            disabled
            class="w-full bg-backrooms-dark/50 border border-backrooms-border/60 px-3 py-2 text-gray-400 text-xs font-mono cursor-not-allowed opacity-80"
          />
        </div>

        <!-- Display Name (Có thể chỉnh sửa) -->
        <div class="space-y-1.5">
          <label class="block text-gray-300 font-bold uppercase tracking-wider">
            {{ localeStore.t('TÊN HIỂN THỊ:', 'DISPLAY NAME:') }}
          </label>
          <input 
            v-model="editForm.displayName"
            type="text"
            class="w-full bg-backrooms-dark border border-backrooms-border px-3 py-2 text-white text-xs focus:outline-none focus:border-backrooms-yellow transition"
            :placeholder="localeStore.t('Nhập tên hiển thị...', 'Enter display name...')"
          />
        </div>

        <!-- Email: KHÔNG THỂ CHỈNH SỬA (LOCKED) -->
        <div class="space-y-1.5 md:col-span-2">
          <div class="flex items-center justify-between">
            <label class="block text-gray-400 font-bold uppercase tracking-wider">
              {{ localeStore.t('ĐỊA CHỈ EMAIL:', 'EMAIL ADDRESS:') }}
            </label>
            <span class="text-[10px] font-mono text-backrooms-rec bg-red-950/40 border border-red-500/50 px-2 py-0.5 flex items-center gap-1 font-bold">
              <Lock class="w-3 h-3" />
              {{ localeStore.t('KHÔNG THỂ THAY ĐỔI', 'CANNOT BE CHANGED') }}
            </span>
          </div>
          <div class="relative">
            <input 
              :value="user.email"
              type="email"
              disabled
              class="w-full bg-backrooms-dark/50 border border-backrooms-border/60 px-3 py-2 text-gray-400 text-xs font-mono cursor-not-allowed opacity-80"
            />
          </div>
        </div>

        <!-- Bio / Lời nhắn sinh tồn -->
        <div class="space-y-1.5 md:col-span-2">
          <label class="block text-gray-300 font-bold uppercase tracking-wider">
            {{ localeStore.t('LỜI NHẮN SINH TỒN:', 'OPERATIVE BIO:') }}
          </label>
          <textarea 
            v-model="editForm.bio"
            rows="3"
            class="w-full bg-backrooms-dark border border-backrooms-border px-3 py-2 text-white text-xs focus:outline-none focus:border-backrooms-yellow transition resize-none font-mono"
            :placeholder="localeStore.t('Nhập lời nhắn hoặc ghi chú hồ sơ...', 'Enter your bio or operative note...')"
          ></textarea>
        </div>
      </div>

      <!-- Các nút hành động Form -->
      <div class="pt-4 border-t border-backrooms-border flex flex-wrap items-center justify-between gap-3">
        <button 
          type="submit"
          :disabled="isSavingProfile"
          class="px-5 py-2.5 bg-backrooms-yellow text-black font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-white transition cursor-pointer disabled:opacity-50"
        >
          <Save class="w-4 h-4" />
          <span>{{ isSavingProfile ? localeStore.t('ĐANG LƯU HỒ SƠ...', 'SAVING PROFILE...') : localeStore.t('LƯU THAY ĐỔI HỒ SƠ', 'SAVE CHANGES') }}</span>
        </button>

        <!-- Nút kích hoạt Modal Đổi Mật Khẩu -->
        <button 
          type="button"
          @click="emit('open-password-modal')"
          class="px-4 py-2 bg-backrooms-dark border border-backrooms-border hover:border-backrooms-yellow text-backrooms-fluorescent font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
        >
          <Key class="w-4 h-4 text-backrooms-yellow" />
          <span>{{ localeStore.t('ĐỔI MẬT KHẨU', 'CHANGE PASSWORD') }}</span>
        </button>
      </div>
    </form>
  </div>
</template>

