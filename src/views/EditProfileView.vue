<script setup lang="ts">
import { ref, computed, onMounted, defineAsyncComponent } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { ArrowLeft, Settings } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useLocaleStore } from '../stores/locale'

import TerminalAlert from '../components/common/TerminalAlert.vue'
import ProfileEditForm from '../components/profile/ProfileEditForm.vue'
import DeleteAccountSection from '../components/profile/DeleteAccountSection.vue'

const ChangePasswordModal = defineAsyncComponent(() => import('../components/profile/ChangePasswordModal.vue'))

const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()

const currentUser = computed(() => authStore.user)

onMounted(() => {
  if (!authStore.isAuthenticated) {
    router.replace('/login')
  }
})

// Thông báo hệ thống
const successMessage = ref('')
const errorMessage = ref('')

const handleSaved = (msg: string) => {
  errorMessage.value = ''
  successMessage.value = msg
}

const handleError = (msg: string) => {
  successMessage.value = ''
  errorMessage.value = msg
}

// Quản lý Modal Đổi mật khẩu
const isPasswordModalOpen = ref(false)

const handlePasswordSuccess = (msg: string) => {
  errorMessage.value = ''
  successMessage.value = msg
}

const handleAccountDeleted = () => {
  router.push('/login?accountDeleted=true')
}
</script>

<template>
  <div v-if="currentUser" class="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto max-w-5xl space-y-8 py-4 font-terminal">
    <!-- Alerts -->
    <TerminalAlert v-if="successMessage" type="success" :message="successMessage" />
    <TerminalAlert v-if="errorMessage" type="error" :message="errorMessage" />

    <!-- MAIN EDIT WINDOW -->
    <div class="border-2 border-backrooms-border bg-backrooms-surface shadow-2xl overflow-hidden">
      <!-- Titlebar with Return Button -->
      <div class="bg-gradient-to-r from-backrooms-carpet via-backrooms-surface-light to-backrooms-carpet px-4 py-2.5 border-b border-backrooms-border flex items-center justify-between text-xs font-bold text-backrooms-yellow select-none">
        <div class="flex items-center gap-2">
          <Settings class="w-4 h-4 text-backrooms-yellow" />
          <span>{{ localeStore.t('QUẢN LÝ HỒ SƠ & BẢO MẬT', 'PROFILE & SECURITY SETTINGS') }}</span>
        </div>

        <!-- Nút Quay lại hồ sơ -->
        <RouterLink 
          to="/profile"
          class="flex items-center gap-1.5 px-3 py-1 bg-black/60 border border-backrooms-border hover:border-backrooms-yellow text-gray-300 hover:text-backrooms-yellow transition font-mono cursor-pointer"
        >
          <ArrowLeft class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('QUAY LẠI HỒ SƠ', 'BACK TO PROFILE') }}</span>
        </RouterLink>
      </div>

      <!-- Content Area -->
      <div class="p-6 space-y-8 bg-backrooms-dark/60">
        <!-- Subcomponent Form Chỉnh sửa thông tin -->
        <ProfileEditForm 
          :user="currentUser!"
          @open-password-modal="isPasswordModalOpen = true"
          @saved="handleSaved"
          @error="handleError"
        />

        <!-- Subcomponent Xóa tài khoản -->
        <DeleteAccountSection 
          :username="currentUser!.username"
          @account-deleted="handleAccountDeleted"
        />
      </div>
    </div>

    <!-- Modal Đổi mật khẩu -->
    <ChangePasswordModal 
      :is-open="isPasswordModalOpen"
      @close="isPasswordModalOpen = false"
      @success="handlePasswordSuccess"
    />
  </div>
</template>
