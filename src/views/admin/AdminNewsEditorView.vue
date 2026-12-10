<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed, defineAsyncComponent } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import {
  ArrowLeft,
  Save,
  Pin,
  User,
  Image as ImageIcon,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Newspaper,
  UploadCloud,
  Trash2,
  RefreshCw,
  Eye,
  FileEdit,
  X
} from 'lucide-vue-next'
import type { AdminNewsPost, NewsPostPayload } from '../../types/admin'
import { adminService } from '../../services/adminService'
import { isLocalhost } from '../../utils/env'
import { sampleAdminNews } from '../../data/samples'
import { newsService } from '../../services/newsService'
import { useLocaleStore } from '../../stores/locale'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal.vue'
const AdminRichTextEditor = defineAsyncComponent(() => import('../../components/admin/AdminRichTextEditor.vue'))

const route = useRoute()
const router = useRouter()
const localeStore = useLocaleStore()

const postId = computed(() => route.params.id as string | undefined)
const isEditMode = computed(() => !!postId.value)

const existingPost = ref<AdminNewsPost | null>(null)
const form = ref<NewsPostPayload>({
  title: '',
  category: 'patch',
  author: 'Nhóm Phát Triển TER',
  authorRole: 'Core Engine Team',
  summary: '',
  bodyText: '',
  imageUrl: '',
  status: 'published',
  pinned: false
})

const error = ref('')
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
const isSaving = ref(false)
const isCancelConfirmOpen = ref(false)
const isPublishConfirmOpen = ref(false)
const isLeaveModalOpen = ref(false)
const pendingRoute = ref<string | null>(null)
const allowLeave = ref(false)

const getFormSnapshot = () => JSON.stringify({
  title: form.value.title,
  category: form.value.category,
  author: form.value.author,
  authorRole: form.value.authorRole,
  summary: form.value.summary,
  bodyText: form.value.bodyText,
  imageUrl: form.value.imageUrl,
  pinned: form.value.pinned
})

const initialSnapshot = ref(getFormSnapshot())

const hasUnsavedChanges = computed(() => {
  return getFormSnapshot() !== initialSnapshot.value
})

const handleBeforeUnload = (e: BeforeUnloadEvent) => {
  if (hasUnsavedChanges.value && !allowLeave.value) {
    e.preventDefault()
    e.returnValue = ''
  }
}

onBeforeRouteLeave((to) => {
  if (allowLeave.value || !hasUnsavedChanges.value) {
    return true
  }
  pendingRoute.value = to.fullPath
  isLeaveModalOpen.value = true
  return false
})

// Quản lý upload ảnh bìa (Cover Image Import)
const coverFileInputRef = ref<HTMLInputElement | null>(null)
const isCoverDragging = ref(false)

const handleCoverFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files[0]) {
    processCoverFile(target.files[0])
  }
}

const handleCoverDrop = (e: DragEvent) => {
  isCoverDragging.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
    processCoverFile(e.dataTransfer.files[0])
  }
}

const processCoverFile = async (file: File) => {
  if (!file.type.startsWith('image/')) {
    error.value = 'Vui lòng chọn tệp định dạng hình ảnh (PNG, JPG, WEBP).'
    return
  }
  if (file.size > 10 * 1024 * 1024) {
    error.value = 'Kích thước ảnh bìa tối đa là 10MB.'
    return
  }

  try {
    const res = await adminService.uploadImage(file)
    if (res.data?.url) {
      const rawBase = (import.meta.env.VITE_API_BASE_URL || '').trim()
      const baseUrl = (!rawBase || rawBase.includes('localhost:5001') || rawBase.includes('localhost:5000'))
        ? ''
        : rawBase.replace(/\/api\/?$/i, '').replace(/\/+$/, '')
      form.value.imageUrl = res.data.url.startsWith('http') ? res.data.url : `${baseUrl}${res.data.url}`
      error.value = ''
      return
    }
  } catch (err) {
    console.warn('Lỗi khi tải ảnh lên server, dùng base64 local fallback:', err)
  }

  const reader = new FileReader()
  reader.onload = (event) => {
    if (event.target?.result) {
      form.value.imageUrl = event.target.result as string
      error.value = ''
    }
  }
  reader.readAsDataURL(file)
}

const triggerCoverFileInput = () => {
  coverFileInputRef.value?.click()
}

const removeCoverImage = () => {
  form.value.imageUrl = ''
  if (coverFileInputRef.value) {
    coverFileInputRef.value.value = ''
  }
}

const formatNow = () => {
  const now = new Date()
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

onMounted(async () => {
  window.addEventListener('beforeunload', handleBeforeUnload)
  if (isEditMode.value && postId.value) {
    let found: AdminNewsPost | null = null
    try {
      const res = await newsService.getNewsDetail(postId.value)
      if (res.data) {
        found = res.data as any
      }
    } catch {
      try {
        const listRes = await adminService.getAdminNews()
        found = listRes.data?.find(p => p.id === postId.value) || null
      } catch {}
    }

    if (!found && isLocalhost()) {
      found = sampleAdminNews.find(p => p.id === postId.value) || null
    }

    if (found) {
      existingPost.value = found
      form.value = {
        id: found.id,
        title: found.title,
        category: found.category,
        author: found.author,
        authorRole: found.authorRole,
        summary: found.summary,
        bodyText: found.bodyText || '',
        imageUrl: found.imageUrl || '',
        status: (found.status as any) || 'draft',
        pinned: found.pinned || false
      }
      initialSnapshot.value = getFormSnapshot()
    }
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
})

const persistPost = async (targetStatus: 'draft' | 'published') => {
  isSaving.value = true
  error.value = ''
  const nowStr = formatNow()
  const finalStatus: 'published' | 'draft' = targetStatus === 'draft' ? 'draft' : 'published'
  const finalPinned = targetStatus === 'draft' ? false : !!form.value.pinned

  const payload: Partial<AdminNewsPost> = {
    title: form.value.title.trim() || localeStore.t('Bản nháp chưa đặt tên', 'Untitled Draft'),
    category: form.value.category,
    author: form.value.author,
    authorRole: form.value.authorRole,
    summary: form.value.summary,
    bodyText: form.value.bodyText,
    imageUrl: form.value.imageUrl,
    status: finalStatus,
    pinned: finalPinned
  }

  try {
    if (isEditMode.value && existingPost.value) {
      try {
        await adminService.updateNews(existingPost.value.id, payload)
      } catch (err) {
        console.error('Lỗi khi cập nhật bài viết qua API:', err)
      }

      existingPost.value.title = payload.title!
      existingPost.value.category = form.value.category
      existingPost.value.author = form.value.author
      existingPost.value.authorRole = form.value.authorRole
      existingPost.value.summary = form.value.summary
      existingPost.value.bodyText = form.value.bodyText
      existingPost.value.imageUrl = form.value.imageUrl
      existingPost.value.status = finalStatus
      existingPost.value.pinned = finalPinned
      existingPost.value.updatedAt = nowStr
    } else {
      const newId = `news-${Date.now().toString().slice(-6)}`
      const newPost: AdminNewsPost = {
        id: newId,
        title: payload.title!,
        category: form.value.category,
        author: form.value.author,
        authorRole: form.value.authorRole,
        summary: form.value.summary,
        imageUrl: form.value.imageUrl,
        bodyText: form.value.bodyText,
        status: finalStatus,
        pinned: finalPinned,
        viewsCount: 0,
        createdAt: nowStr
      }

      try {
        const res = await adminService.createNews(payload)
        if (res.data?.id) {
          newPost.id = res.data.id
        }
      } catch (err) {
        console.error('Lỗi khi tạo bài viết qua API:', err)
      }
      existingPost.value = newPost
    }

    form.value.status = finalStatus
    form.value.pinned = finalPinned
    initialSnapshot.value = getFormSnapshot()
  } finally {
    isSaving.value = false
  }
}

const handleSaveDraft = async () => {
  await persistPost('draft')
  toastMessage.value = {
    type: 'info',
    text: localeStore.t('Đã lưu bản nháp thành công!', 'Draft saved successfully!')
  }
}

const requestPublish = () => {
  if (!form.value.title.trim()) {
    error.value = localeStore.t('Vui lòng nhập tiêu đề bài viết.', 'Please enter post title.')
    return
  }
  if (!form.value.summary.trim()) {
    error.value = localeStore.t('Vui lòng nhập đoạn tóm tắt bài viết.', 'Please enter post summary.')
    return
  }
  if (!form.value.bodyText.trim()) {
    error.value = localeStore.t('Vui lòng nhập nội dung chi tiết bài viết.', 'Please enter post content.')
    return
  }
  error.value = ''
  isPublishConfirmOpen.value = true
}

const confirmPublish = async () => {
  isPublishConfirmOpen.value = false
  await persistPost('published')
  toastMessage.value = {
    type: 'success',
    text: isEditMode.value
      ? localeStore.t('Đã cập nhật và xuất bản bài viết!', 'Post updated and published!')
      : localeStore.t(`Đã xuất bản bài viết mới "${form.value.title}"!`, `Published new post "${form.value.title}"!`)
  }
  allowLeave.value = true
  setTimeout(() => {
    router.push('/admin/news')
  }, 800)
}

const confirmCancelPost = () => {
  isCancelConfirmOpen.value = false
  allowLeave.value = true
  router.push('/admin/news')
}

const handleLeaveDiscard = () => {
  const target = pendingRoute.value || '/admin/news'
  isLeaveModalOpen.value = false
  pendingRoute.value = null
  allowLeave.value = true
  router.push(target)
}

const handleLeaveSaveDraft = async () => {
  const target = pendingRoute.value || '/admin/news'
  await persistPost('draft')
  isLeaveModalOpen.value = false
  pendingRoute.value = null
  allowLeave.value = true
  router.push(target)
}
</script>

<template>
  <div class="space-y-6 max-w-7xl mx-auto font-sans relative">
    <!-- Toast Notification Banner -->
    <transition
      enter-active-class="transform ease-out duration-300 transition"
      enter-from-class="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
      enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="toastMessage"
        :class="[
          'fixed bottom-6 right-6 z-50 p-4 rounded-lg border shadow-xl flex items-center gap-3 font-mono text-xs max-w-md',
          toastMessage.type === 'success' ? 'bg-emerald-950 border-emerald-500 text-emerald-200' :
          'bg-sky-950 border-sky-500 text-sky-200'
        ]"
      >
        <CheckCircle class="w-5 h-5 text-emerald-400 shrink-0" />
        <span>{{ toastMessage.text }}</span>
      </div>
    </transition>

    <!-- Top Navigation Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
      <div class="flex items-center gap-3">
        <router-link
          to="/admin/news"
          class="p-2 rounded bg-[#151922] border border-[#262c3b] hover:border-amber-400 text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Quay lại danh sách bản tin', 'Back to news list')"
        >
          <ArrowLeft class="w-4 h-4" />
        </router-link>

        <div>
          <span v-if="existingPost" class="text-xs font-mono text-zinc-500 block">ID: {{ existingPost.id }}</span>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide">
            {{ isEditMode ? localeStore.t('Chỉnh Sửa Bài Viết CMS', 'Edit CMS Post') : localeStore.t('Biên Tập Bản Tin Mới', 'Compose New Post') }}
          </h1>
        </div>
      </div>

      <!-- Action Buttons: Cancel Post (Đỏ) + Save Draft + Publish Post (Vàng) -->
      <div class="flex flex-wrap items-center gap-2.5">
        <router-link
          v-if="isEditMode && postId"
          :to="`/admin/news/${postId}`"
          class="px-3.5 py-2 rounded text-xs font-mono text-amber-300 hover:text-white bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 transition flex items-center gap-1.5"
          :title="localeStore.t('Xem trước bài viết trên trang Admin', 'Preview post on Admin')"
        >
          <Eye class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Xem Bài Viết', 'View Post') }}</span>
        </router-link>

        <button
          type="button"
          @click="isCancelConfirmOpen = true"
          :disabled="isSaving"
          class="px-4 py-2 rounded text-xs font-mono font-bold bg-red-600/90 hover:bg-red-500 text-white transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <X class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Hủy Thay Đổi', 'Cancel Changes') }}</span>
        </button>

        <button
          type="button"
          @click="handleSaveDraft"
          :disabled="isSaving"
          class="px-4 py-2 rounded text-xs font-mono font-semibold bg-[#181d28] hover:bg-[#222938] border border-[#2f374b] text-zinc-200 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <FileEdit class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Lưu Nháp', 'Save Draft') }}</span>
        </button>

        <button
          type="button"
          @click="requestPublish"
          :disabled="isSaving"
          class="px-5 py-2 rounded bg-amber-400 text-black font-bold text-xs font-mono flex items-center gap-1.5 hover:bg-amber-300 transition shadow-md shadow-amber-400/20 cursor-pointer disabled:opacity-50"
        >
          <Save class="w-4 h-4" />
          <span>{{ isEditMode ? localeStore.t('Lưu & Xuất Bản', 'Save & Publish') : localeStore.t('Xuất Bản Bài Viết', 'Publish Post') }}</span>
        </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="p-3 bg-red-950/60 border border-red-700/50 rounded text-red-300 text-xs flex items-center gap-2 font-mono">
      <AlertCircle class="w-4 h-4 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <!-- Main Grid Layout: Editor on Left (col-span-8), Metadata Sidebar on Right (col-span-4) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- CỘT TRÁI: TIÊU ĐỀ & NỘI DUNG SOẠN THẢO (8 CỘT) -->
      <div class="lg:col-span-8 space-y-5">
        <!-- Box Tiêu đề -->
        <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg space-y-4 shadow-lg shadow-black/40">
          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Tiêu Đề Bản Tin *', 'Post Title *') }}
            </label>
            <input
              v-model="form.title"
              type="text"
              :placeholder="localeStore.t('Nhập tiêu đề thông báo, bản cập nhật hoặc devlog...', 'Enter announcement, patch notes, or devlog title...')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-3 text-white font-semibold text-base focus:border-amber-400 focus:outline-none placeholder-zinc-500"
              required
            />
          </div>

          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Đoạn Tóm Tắt (Summary) *', 'Summary *') }}
            </label>
            <textarea
              v-model="form.summary"
              rows="2"
              :placeholder="localeStore.t('Đoạn văn ngắn xuất hiện trên thẻ preview bài viết ngoài trang chủ...', 'Short summary displayed on the homepage post preview card...')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-300 text-xs focus:border-amber-400 focus:outline-none placeholder-zinc-500 leading-relaxed"
              required
            ></textarea>
          </div>
        </div>

        <!-- Box Trình Soạn Thảo Phong Phú Có Chèn Hình Ảnh -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <label class="text-xs font-mono uppercase text-zinc-400 font-semibold flex items-center gap-1.5">
              <Newspaper class="w-4 h-4 text-amber-400" />
              <span>{{ localeStore.t('Nội Dung Chi Tiết Bài Viết (Hỗ Trợ Chèn Hình Ảnh & Xem Trước Trực Quan)', 'Post Content (Supports Image Upload & Live Preview)') }}</span>
            </label>
          </div>

          <AdminRichTextEditor v-model="form.bodyText" />
        </div>
      </div>

      <!-- CỘT PHẢI: THÔNG SỐ XUẤT BẢN & LỊCH SỬ CHỈNH SỬA (4 CỘT) -->
      <div class="lg:col-span-4 space-y-5">
        <!-- Box 1: Cấu Hình Xuất Bản -->
        <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg space-y-4 shadow-lg shadow-black/40">
          <h3 class="text-xs font-mono uppercase font-bold text-white border-b border-[#222732] pb-2.5 flex items-center gap-2">
            <Save class="w-4 h-4 text-amber-400" />
            <span>{{ localeStore.t('Thiết Lập Xuất Bản', 'Publish Settings') }}</span>
          </h3>

          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1">
              {{ localeStore.t('Chuyên Mục *', 'Category *') }}
            </label>
            <select
              v-model="form.category"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none"
            >
              <option value="patch">{{ localeStore.t('Bản Cập Nhật (Patch Notes)', 'Patch Notes') }}</option>
              <option value="devlog">{{ localeStore.t('Devlog', 'Devlog') }}</option>
            </select>
          </div>

          <!-- Ghim Checkbox -->
          <div class="pt-2">
            <label class="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                v-model="form.pinned"
                class="w-4 h-4 rounded bg-[#181d28] border-[#262c3b] text-amber-400 focus:ring-0"
              />
              <span class="text-xs text-zinc-300 font-medium flex items-center gap-1.5">
                <Pin class="w-3.5 h-3.5 text-amber-400" />
                <span>{{ localeStore.t('Ghim bài lên Banner Trang Chủ', 'Pin to Homepage Banner') }}</span>
              </span>
            </label>
          </div>
        </div>

        <!-- Box 2: Thông Tin Tác Giả -->
        <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg space-y-4 shadow-lg shadow-black/40">
          <h3 class="text-xs font-mono uppercase font-bold text-white border-b border-[#222732] pb-2.5 flex items-center gap-2">
            <User class="w-4 h-4 text-amber-400" />
            <span>{{ localeStore.t('Tác Giả', 'Author') }}</span>
          </h3>

          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1">
              {{ localeStore.t('Tác Giả', 'Author') }}
            </label>
            <input
              v-model="form.author"
              type="text"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1">
              {{ localeStore.t('Phụ Trách', 'Department') }}
            </label>
            <input
              v-model="form.authorRole"
              type="text"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <!-- Box 3: Ảnh Bìa Minh Họa (Cover Image Import) -->
        <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg space-y-3.5 shadow-lg shadow-black/40">
          <div class="border-b border-[#222732] pb-2.5">
            <h3 class="text-xs font-mono uppercase font-bold text-white flex items-center gap-2">
              <ImageIcon class="w-4 h-4 text-amber-400" />
              <span>{{ localeStore.t('Ảnh Bìa Bài Viết (Cover)', 'Post Cover Image') }}</span>
            </h3>
          </div>

          <!-- Hidden File Input -->
          <input
            ref="coverFileInputRef"
            type="file"
            accept="image/*"
            class="hidden"
            @change="handleCoverFileChange"
          />

          <!-- Tải lên từ máy tính -->
          <div>
            <!-- Khi đã có ảnh -->
            <div v-if="form.imageUrl" class="p-3 bg-[#0c0e14] border border-[#262c3b] rounded-lg space-y-3">
              <div class="relative w-full max-h-40 rounded overflow-hidden bg-black border border-[#222732] flex items-center justify-center">
                <img
                  :src="form.imageUrl"
                  alt="Cover preview"
                  class="w-full h-36 object-cover"
                />
              </div>

              <div class="flex items-center justify-between font-mono text-xs">
                <span class="text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>{{ localeStore.t('ĐÃ IMPORT ẢNH BÌA', 'COVER IMPORTED') }}</span>
                </span>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="triggerCoverFileInput"
                    class="px-2 py-1 bg-[#181d28] hover:bg-[#202736] border border-[#2b3345] text-zinc-200 text-xs rounded transition flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw class="w-3 h-3 text-amber-400" />
                    <span>{{ localeStore.t('Đổi Ảnh', 'Change') }}</span>
                  </button>

                  <button
                    type="button"
                    @click="removeCoverImage"
                    class="px-2 py-1 bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-300 text-xs rounded transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 class="w-3 h-3 text-red-400" />
                    <span>{{ localeStore.t('Gỡ', 'Remove') }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Khi chưa có ảnh -->
            <div
              v-else
              @click="triggerCoverFileInput"
              @dragover.prevent="isCoverDragging = true"
              @dragleave.prevent="isCoverDragging = false"
              @drop.prevent="handleCoverDrop"
              class="border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-1.5 group"
              :class="isCoverDragging ? 'border-amber-400 bg-amber-400/10' : 'border-[#262c3b] bg-[#0c0e14] hover:border-amber-400/60 hover:bg-[#121620]'"
            >
              <div class="w-8 h-8 rounded-full bg-[#181d28] border border-[#2b3345] flex items-center justify-center text-zinc-400 group-hover:text-amber-400 transition">
                <UploadCloud class="w-4 h-4" />
              </div>
              <span class="text-xs font-bold text-zinc-200 group-hover:text-amber-400 transition block">
                {{ localeStore.t('Bấm để chọn file ảnh bìa hoặc kéo thả', 'Click to select cover image or drag & drop') }}
              </span>
              <span class="text-[10px] text-zinc-500 font-mono block">
                {{ localeStore.t('JPG, PNG, WEBP (Tối đa 5MB)', 'JPG, PNG, WEBP (Max 5MB)') }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal 1: Xác Nhận Hủy Thay Đổi -->
    <AdminConfirmModal
      :is-open="isCancelConfirmOpen"
      :title="localeStore.t('Xác nhận hủy thay đổi', 'Confirm Cancel Changes')"
      :message="localeStore.t('Bạn có chắc chắn muốn hủy mọi thay đổi chưa lưu và quay lại danh sách bản tin?', 'Are you sure you want to discard all unsaved changes and return to the news list?')"
      :confirm-text="localeStore.t('Xác Nhận Hủy', 'Discard Changes')"
      @close="isCancelConfirmOpen = false"
      @confirm="confirmCancelPost"
    />

    <!-- Modal 2: Xác Nhận Xuất Bản Bài Viết -->
    <div
      v-if="isPublishConfirmOpen"
      class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      @click.self="isPublishConfirmOpen = false"
    >
      <div class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-md w-full p-5 space-y-4 shadow-2xl">
        <div class="flex items-start gap-3">
          <div class="p-2 rounded bg-amber-400/10 border border-amber-400/20 text-amber-400 shrink-0">
            <Save class="w-5 h-5" />
          </div>
          <div class="space-y-1.5 min-w-0">
            <h3 class="text-base font-bold text-white">
              {{ localeStore.t('Xác nhận xuất bản bài viết', 'Confirm Publish Post') }}
            </h3>
            <p class="text-xs text-zinc-400 leading-relaxed">
              {{ localeStore.t(
                `Bài viết '${form.title}' sẽ được đăng công khai lên trang Tin tức.`,
                `Post '${form.title}' will be published publicly to the News page.`
              ) }}
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-[#222732]">
          <button
            type="button"
            @click="isPublishConfirmOpen = false"
            class="px-4 py-2 rounded text-xs font-mono font-medium bg-[#1c2230] text-zinc-300 hover:text-white hover:bg-[#262c3b] transition cursor-pointer"
          >
            {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
          </button>
          <button
            type="button"
            @click="confirmPublish"
            class="px-4 py-2 rounded text-xs font-mono font-bold bg-amber-400 hover:bg-amber-300 text-black transition cursor-pointer"
          >
            {{ localeStore.t('Xác Nhận Xuất Bản', 'Confirm Publish') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal 3: Cảnh Báo Rời Trang Khi Đang Soạn Thảo -->
    <div
      v-if="isLeaveModalOpen"
      class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      @click.self="isLeaveModalOpen = false"
    >
      <div class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-md w-full p-5 space-y-4 shadow-2xl">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-3">
            <div class="p-2 rounded bg-amber-400/10 border border-amber-400/20 text-amber-400 shrink-0">
              <AlertTriangle class="w-5 h-5" />
            </div>
            <div class="space-y-1.5">
              <h3 class="text-base font-bold text-white">
                {{ localeStore.t('Bạn có thay đổi chưa lưu', 'Unsaved Changes') }}
              </h3>
              <p class="text-xs text-zinc-400 leading-relaxed">
                {{ localeStore.t(
                  'Bạn đang rời khỏi trang soạn thảo. Bạn muốn lưu bản nháp hay hủy bỏ nội dung hiện tại?',
                  'You are leaving the editor. Would you like to save as a draft or discard your changes?'
                ) }}
              </p>
            </div>
          </div>
          <button
            type="button"
            @click="isLeaveModalOpen = false"
            class="p-1 text-zinc-400 hover:text-white transition"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#222732]">
          <button
            type="button"
            @click="handleLeaveDiscard"
            class="px-3.5 py-2 rounded text-xs font-mono font-bold bg-red-600/90 hover:bg-red-500 text-white transition cursor-pointer"
          >
            {{ localeStore.t('Hủy & Rời Trang', 'Discard & Leave') }}
          </button>
          <button
            type="button"
            @click="handleLeaveSaveDraft"
            :disabled="isSaving"
            class="px-3.5 py-2 rounded text-xs font-mono font-bold bg-amber-400 hover:bg-amber-300 text-black transition cursor-pointer disabled:opacity-50"
          >
            {{ localeStore.t('Lưu Nháp & Rời Trang', 'Save Draft & Leave') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
