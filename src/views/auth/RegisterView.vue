<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { 
  User, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  Terminal, 
  UserPlus
} from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { getTranslatedText } from '../../utils/autoTranslate'
import TerminalAlert from '../../components/common/TerminalAlert.vue'
import RetroButton from '../../components/common/RetroButton.vue'

const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')

const registerData = ref({
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const handleRegister = async () => {
  errorMessage.value = ''

  if (!registerData.value.username || !registerData.value.email || !registerData.value.password) {
    errorMessage.value = localeStore.t(
      'Vui lòng điền đầy đủ các trường thông tin đăng ký.',
      'Please fill in all required registration fields.'
    )
    return
  }

  if (registerData.value.password.length < 6) {
    errorMessage.value = localeStore.t(
      'Mật khẩu phải có độ dài tối thiểu 6 ký tự.',
      'Password must be at least 6 characters long.'
    )
    return
  }

  if (registerData.value.password !== registerData.value.confirmPassword) {
    errorMessage.value = localeStore.t(
      'Mật khẩu xác nhận không trùng khớp.',
      'Confirmation password does not match.'
    )
    return
  }

  isLoading.value = true
  try {
    await authStore.register({
      username: registerData.value.username.trim(),
      email: registerData.value.email.trim(),
      password: registerData.value.password
    })

    // Điều hướng trực tiếp sang trang xác thực OTP với URL query parameter
    router.push({
      path: '/verify-email',
      query: {
        email: registerData.value.email.trim(),
        registered: 'true',
        purpose: 'register'
      }
    })
  } catch (err: any) {
    if (err?.errors && Array.isArray(err.errors)) {
      errorMessage.value = err.errors.join('; ')
    } else {
      errorMessage.value =
        err?.message ||
        localeStore.t(
          'Đăng ký không thành công. Vui lòng thử lại.',
          'Registration failed. Please try again.'
        )
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="space-y-8 py-4 max-w-xl mx-auto font-terminal">
    <!-- RETRO CONTAINER: FORM ĐĂNG KÝ -->
    <div class="border-2 border-backrooms-border bg-backrooms-surface shadow-2xl overflow-hidden">
      <!-- Titlebar Cửa sổ -->
      <div class="bg-gradient-to-r from-backrooms-carpet via-backrooms-surface-light to-backrooms-carpet px-4 py-2 border-b border-backrooms-border flex items-center justify-between text-xs font-bold text-backrooms-yellow select-none">
        <div class="flex items-center gap-2">
          <Terminal class="w-4 h-4 text-backrooms-rec" />
          <span>{{ localeStore.t('KHỞI TẠO HỒ SƠ KHẢO SÁT VIÊN MỚI', 'CREATE NEW OPERATIVE PROFILE') }}</span>
        </div>
      </div>

      <!-- FORM ĐĂNG KÝ -->
      <div class="p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div>
              <span class="text-[11px] font-mono text-backrooms-yellow font-bold block uppercase tracking-wider">
                {{ localeStore.t('HỒ SƠ KHẢO SÁT VIÊN', 'OPERATIVE ENROLLMENT') }}
              </span>
              <h2 class="text-xl font-classic font-bold text-white mt-0.5">
                {{ localeStore.t('ĐĂNG KÝ TÀI KHOẢN MỚI', 'CREATE NEW ACCOUNT') }}
              </h2>
            </div>

            <!-- THÔNG BÁO LỖI -->
            <TerminalAlert
              v-if="errorMessage"
              type="error"
              :message="getTranslatedText(errorMessage, localeStore.locale, { allowSingleWordEnToVi: true })"
            />

            <!-- FORM -->
            <form @submit.prevent="handleRegister" class="space-y-3">
              <div class="space-y-1">
                <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                  {{ localeStore.t('TÊN ĐĂNG NHẬP:', 'USERNAME:') }}
                </label>
                <div class="relative">
                  <User class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="registerData.username"
                    type="text" 
                    :placeholder="localeStore.t('Ví dụ: Kaine_Survivor...', 'Example: Kaine_Survivor...')"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                  />
                </div>
              </div>

              <div class="space-y-1">
                <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                  {{ localeStore.t('ĐỊA CHỈ EMAIL XÁC THỰC:', 'VERIFICATION EMAIL:') }}
                </label>
                <div class="relative">
                  <Mail class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="registerData.email"
                    type="email" 
                    placeholder="name@example.com..."
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                  />
                </div>
              </div>

              <div class="space-y-1">
                <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                  {{ localeStore.t('MẬT KHẨU:', 'PASSWORD:') }}
                </label>
                <div class="relative">
                  <Lock class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="registerData.password"
                    :type="showPassword ? 'text' : 'password'" 
                    :placeholder="localeStore.t('Ít nhất 6 ký tự...', 'At least 6 characters...')"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-10 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                  />
                  <button 
                    type="button" 
                    @click="showPassword = !showPassword"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
                  >
                    <component :is="showPassword ? EyeOff : Eye" class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div class="space-y-1">
                <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                  {{ localeStore.t('XÁC NHẬN MẬT KHẨU:', 'CONFIRM PASSWORD:') }}
                </label>
                <div class="relative">
                  <Lock class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="registerData.confirmPassword"
                    :type="showConfirmPassword ? 'text' : 'password'" 
                    :placeholder="localeStore.t('Nhập lại mật khẩu...', 'Re-enter your password...')"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-10 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                  />
                  <button 
                    type="button" 
                    @click="showConfirmPassword = !showConfirmPassword"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
                  >
                    <component :is="showConfirmPassword ? EyeOff : Eye" class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <RetroButton
                type="submit"
                variant="bevel"
                :disabled="isLoading"
                class="w-full mt-2"
              >
                <UserPlus class="w-4 h-4 text-backrooms-rec" />
                <span>{{ isLoading ? localeStore.t('ĐANG KHỞI TẠO...', 'CREATING ACCOUNT...') : localeStore.t('TẠO TÀI KHOẢN MỚI', 'CREATE ACCOUNT') }}</span>
              </RetroButton>
            </form>
          </div>

          <div class="border-t border-backrooms-border pt-4 text-center text-xs font-mono text-gray-400">
            {{ localeStore.t('Đã có hồ sơ khảo sát viên?', 'Already have an account?') }}
            <RouterLink to="/login" class="text-backrooms-yellow font-bold underline ml-1 hover:text-white">
              {{ localeStore.t('Quay lại Đăng nhập »', 'Back to Login »') }}
            </RouterLink>
          </div>
      </div>
    </div>
  </div>
</template>
