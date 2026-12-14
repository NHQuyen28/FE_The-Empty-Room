<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import {
  X,
  Save,
  Shirt,
  AlertCircle,
  UploadCloud,
  Trash2,
  RefreshCw,
  Star,
  Plus,
  Loader2
} from 'lucide-vue-next'
import type { AdminStoreItem, StoreItemPayload } from '../../types/admin'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { getSkinImages, handleSkinImageError } from '../../utils/skinImages'
import { validateUploadImageFile, getApiErrorMessage } from '../../utils/apiErrors'

const MAX_IMAGES = 4
const MIN_SKIN_PRICE = 2000
const MAX_SKIN_PRICE = 100000000
const SKIN_KEY_REGEX = /^[a-zA-Z0-9_-]{1,24}$/

const localeStore = useLocaleStore()

const props = withDefaults(
  defineProps<{
    isOpen: boolean
    item: AdminStoreItem | null
    isSaving?: boolean
  }>(),
  {
    isSaving: false
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', payload: StoreItemPayload): void
}>()

const form = ref<StoreItemPayload>({
  itemKey: '',
  name: '',
  category: 'outfit',
  rarity: 'rare',
  price: 85000,
  description: '',
  imageUrl: '',
  imageUrls: [],
  imagePlaceholderText: '',
  status: 'active',
  sortOrder: 0
})

const error = ref('')
const formBodyRef = ref<HTMLFormElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const replaceInputRef = ref<HTMLInputElement | null>(null)
const replaceTargetIndex = ref<number | null>(null)
const isDragging = ref(false)
const isUploading = ref(false)

const scrollToModalTop = async () => {
  await nextTick()
  formBodyRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(error, (newError) => {
  if (newError) {
    scrollToModalTop()
  }
})

const imageList = computed(() => form.value.imageUrls || [])
const remainingSlots = computed(() => Math.max(0, MAX_IMAGES - imageList.value.length))

const syncFormFromProps = () => {
  if (props.item) {
    const existingImages = getSkinImages(props.item).slice(0, MAX_IMAGES)
    form.value = {
      id: props.item.id,
      itemKey: props.item.itemKey || '',
      name: props.item.name,
      category: 'outfit',
      rarity: props.item.rarity,
      price: props.item.price,
      description: props.item.description,
      imageUrl: existingImages[0] || '',
      imageUrls: [...existingImages],
      imagePlaceholderText: props.item.imagePlaceholderText || '',
      status: props.item.status === 'hidden' ? 'hidden' : 'active',
      sortOrder: props.item.sortOrder ?? 0
    }
  } else {
    form.value = {
      itemKey: '',
      name: '',
      category: 'outfit',
      rarity: 'rare',
      price: 85000,
      description: '',
      imageUrl: '',
      imageUrls: [],
      imagePlaceholderText: '',
      status: 'active',
      sortOrder: 0
    }
  }
  error.value = ''
  isDragging.value = false
  replaceTargetIndex.value = null
}

watch(
  () => [props.item, props.isOpen],
  ([, open]) => {
    if (open) {
      syncFormFromProps()
    }
  },
  { immediate: true }
)

const getSanitizedSkinId = (): string | null => {
  const raw = (form.value.itemKey || '').trim().toLowerCase()
  if (!raw) {
    error.value = localeStore.t(
      'Vui lòng nhập Mã Trang Phục (Character ID) trước khi tải ảnh lên để hệ thống lưu đúng thư mục.',
      'Please enter the Skin Key (Skin ID) before uploading images so files are saved to the right folder.'
    )
    return null
  }
  if (!SKIN_KEY_REGEX.test(raw)) {
    error.value = localeStore.t(
      'Mã Trang Phục chỉ được chứa chữ cái, số, dấu gạch dưới (_) hoặc gạch ngang (-), tối đa 24 ký tự.',
      'Skin Key may only contain letters, numbers, underscores (_) or hyphens (-), max 24 characters.'
    )
    return null
  }
  return raw
}

const uploadSingleImage = async (file: File, skinId: string): Promise<string | null> => {
  const validationErr = validateUploadImageFile(file, localeStore.locale)
  if (validationErr) {
    error.value = validationErr
    scrollToModalTop()
    return null
  }

  try {
    const res = await adminService.uploadSkinImage(file, skinId)
    if (res.data?.url) {
      // Giữ nguyên đường dẫn tương đối (/images/characters/multiplay-characters/{skinId}/...) để đồng bộ dev/prod
      return res.data.url
    }
    error.value = localeStore.t('Máy chủ không trả về đường dẫn hình ảnh.', 'Server did not return an image URL.')
    return null
  } catch (err) {
    console.error('Lỗi khi tải ảnh skin lên server:', err)
    error.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể tải ảnh lên máy chủ. Vui lòng kiểm tra định dạng (PNG/JPG/WEBP) và kích thước <= 10MB.',
      'Failed to upload image to server. Please check file format (PNG/JPG/WEBP) and size <= 10MB.'
    )
    scrollToModalTop()
    return null
  }
}

const syncDefaultImageUrl = () => {
  const list = form.value.imageUrls || []
  form.value.imageUrl = list[0] || ''
}

const processMultipleFiles = async (files: FileList | File[]) => {
  const fileArray = Array.from(files)
  if (fileArray.length === 0) return

  const skinId = getSanitizedSkinId()
  if (!skinId) return

  const currentCount = imageList.value.length
  if (currentCount >= MAX_IMAGES) {
    error.value = localeStore.t(
      `Đã đạt giới hạn tối đa ${MAX_IMAGES}/${MAX_IMAGES} hình ảnh.`,
      `Maximum limit of ${MAX_IMAGES}/${MAX_IMAGES} images reached.`
    )
    return
  }

  if (currentCount + fileArray.length > MAX_IMAGES) {
    error.value = localeStore.t(
      `Mỗi trang phục chỉ được tối đa ${MAX_IMAGES} ảnh (hiện có ${currentCount}/${MAX_IMAGES}, bạn vừa chọn ${fileArray.length} ảnh).`,
      `Each skin supports at most ${MAX_IMAGES} images (currently ${currentCount}/${MAX_IMAGES}, selected ${fileArray.length}).`
    )
    return
  }

  error.value = ''
  isUploading.value = true
  try {
    const nextImages = [...imageList.value]
    for (const file of fileArray) {
      const uploadedUrl = await uploadSingleImage(file, skinId)
      if (uploadedUrl) {
        nextImages.push(uploadedUrl)
      }
    }
    form.value.imageUrls = nextImages.slice(0, MAX_IMAGES)
    syncDefaultImageUrl()
  } finally {
    isUploading.value = false
    if (fileInputRef.value) {
      fileInputRef.value.value = ''
    }
  }
}

const handleFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    processMultipleFiles(target.files)
  }
}

const handleDrop = (e: DragEvent) => {
  isDragging.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    processMultipleFiles(e.dataTransfer.files)
  }
}

const triggerFileInput = () => {
  if (remainingSlots.value <= 0 || isUploading.value) return
  if (!getSanitizedSkinId()) return
  fileInputRef.value?.click()
}

const triggerReplaceImage = (index: number) => {
  if (isUploading.value) return
  if (!getSanitizedSkinId()) return
  replaceTargetIndex.value = index
  replaceInputRef.value?.click()
}

const handleReplaceFileChange = async (e: Event) => {
  const target = e.target as HTMLInputElement
  const idx = replaceTargetIndex.value
  replaceTargetIndex.value = null

  if (!target.files || !target.files[0] || idx === null) return

  const skinId = getSanitizedSkinId()
  if (!skinId) return

  error.value = ''
  isUploading.value = true
  try {
    const uploadedUrl = await uploadSingleImage(target.files[0], skinId)
    if (uploadedUrl) {
      const nextImages = [...imageList.value]
      nextImages[idx] = uploadedUrl
      form.value.imageUrls = nextImages
      syncDefaultImageUrl()
    }
  } finally {
    isUploading.value = false
    if (replaceInputRef.value) {
      replaceInputRef.value.value = ''
    }
  }
}

const setAsDefaultImage = (index: number) => {
  if (index <= 0 || index >= imageList.value.length) return
  const nextImages = [...imageList.value]
  const [selected] = nextImages.splice(index, 1)
  if (selected) {
    nextImages.unshift(selected)
    form.value.imageUrls = nextImages
    syncDefaultImageUrl()
  }
}

const removeImageAt = (index: number) => {
  const nextImages = imageList.value.filter((_, i) => i !== index)
  form.value.imageUrls = nextImages
  syncDefaultImageUrl()
}

const handleSave = () => {
  if (props.isSaving || isUploading.value) return
  if (!form.value.name.trim()) {
    error.value = localeStore.t('Vui lòng nhập tên trang phục.', 'Please enter the character skin name.')
    return
  }

  const normalizedKey = (form.value.itemKey || '').trim().toLowerCase()
  if (!normalizedKey) {
    error.value = localeStore.t(
      'Vui lòng nhập Mã Trang Phục (trùng Character ID trong Unity, tối đa 24 ký tự).',
      'Please enter the Skin Key (matches Unity Character ID, max 24 characters).'
    )
    return
  }
  if (!SKIN_KEY_REGEX.test(normalizedKey)) {
    error.value = localeStore.t(
      'Mã Trang Phục chỉ được chứa chữ cái, số, dấu gạch dưới (_) hoặc gạch ngang (-), tối đa 24 ký tự.',
      'Skin Key may only contain letters, numbers, underscores (_) or hyphens (-), max 24 characters.'
    )
    return
  }
  if (
    !Number.isFinite(form.value.price) ||
    form.value.price < MIN_SKIN_PRICE ||
    form.value.price > MAX_SKIN_PRICE
  ) {
    error.value = localeStore.t(
      'Giá bán trang phục phải nằm trong khoảng 2.000 – 100.000.000 VNĐ.',
      'Skin price must be between 2,000 and 100,000,000 VND.'
    )
    return
  }

  if (form.value.status !== 'active' && form.value.status !== 'hidden') {
    error.value = localeStore.t(
      'Trạng thái mở bán chỉ chấp nhận "active" hoặc "hidden".',
      'Listing status must be either "active" or "hidden".'
    )
    return
  }

  if (!form.value.description || !form.value.description.trim()) {
    error.value = localeStore.t(
      'Vui lòng nhập mô tả trang phục.',
      'Please enter a skin description.'
    )
    return
  }

  const normalizedImages = imageList.value.map(u => u.trim()).filter(Boolean)
  if (normalizedImages.length < 1 || normalizedImages.length > MAX_IMAGES) {
    error.value = localeStore.t(
      `Vui lòng tải lên từ 1 đến ${MAX_IMAGES} hình ảnh minh họa cho trang phục.`,
      `Please upload between 1 and ${MAX_IMAGES} preview images for this skin.`
    )
    return
  }

  error.value = ''
  emit('save', {
    ...form.value,
    itemKey: normalizedKey,
    description: form.value.description.trim(),
    category: 'outfit',
    sortOrder: Number.isFinite(form.value.sortOrder) ? Math.trunc(form.value.sortOrder as number) : 0,
    imageUrls: normalizedImages,
    imageUrl: normalizedImages[0]
  })
}
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
  >
    <div
      class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-2xl w-full shadow-2xl shadow-black overflow-hidden flex flex-col max-h-[90vh]"
    >
      <!-- Header -->
      <div class="p-4 sm:p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
        <div class="flex items-center gap-2.5">
          <div class="p-2 rounded bg-amber-400/10 border border-amber-400/20 text-amber-400">
            <Shirt class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-bold text-base text-white">
              {{ item ? localeStore.t('CHỈNH SỬA TRANG PHỤC', 'EDIT CHARACTER SKIN') : localeStore.t('THÊM MỚI TRANG PHỤC', 'ADD NEW CHARACTER SKIN') }}
            </h3>
          </div>
        </div>

        <button
          type="button"
          :disabled="isSaving"
          @click="emit('close')"
          class="p-1.5 text-zinc-400 hover:text-white hover:bg-[#202736] rounded transition-colors cursor-pointer disabled:opacity-40"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Body Form -->
      <form ref="formBodyRef" @submit.prevent="handleSave" class="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm">
        <div v-if="error" class="p-3 bg-red-950/60 border border-red-700/50 rounded text-red-300 text-xs flex items-center gap-2">
          <AlertCircle class="w-4 h-4 shrink-0" />
          <span>{{ error }}</span>
        </div>

        <!-- Tên Trang Phục -->
        <div>
          <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
            {{ localeStore.t('Tên Trang Phục *', 'Skin Name *') }}
          </label>
          <input
            v-model="form.name"
            type="text"
            :placeholder="localeStore.t('Ví dụ: Soldier, Vanguard, The Boss...', 'Example: Soldier, Vanguard, The Boss...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none"
            required
          />
        </div>

        <!-- Item Key (chỉ cho nhập khi tạo mới, khóa khi chỉnh sửa theo BE contract) -->
        <div>
          <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
            {{
              item
                ? localeStore.t('Mã Trang Phục (Character ID — Không thể đổi)', 'Skin Key (Skin ID — Read-only)')
                : localeStore.t('Mã Trang Phục (Character ID) *', 'Skin Key (Skin ID) *')
            }}
          </label>
          <input
            v-model="form.itemKey"
            type="text"
            maxlength="24"
            :disabled="!!item || isSaving"
            :placeholder="localeStore.t('VD: kane, soldier, vanguard, the_boss', 'e.g. kane, soldier, vanguard, the_boss')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 font-mono focus:border-amber-400 focus:outline-none placeholder-zinc-500 disabled:opacity-60 disabled:cursor-not-allowed"
            required
          />
          <p class="text-[11px] text-zinc-500 font-mono mt-1">
            {{
              item
                ? localeStore.t('Mã vật phẩm được cố định sau khi tạo để bảo toàn dữ liệu kho đồ người chơi.', 'Item key is immutable after creation to protect player inventory references.')
                : localeStore.t('Trùng với Character ID trong Unity (tối đa 24 ký tự: chữ, số, _, -).', 'Matches Unity Character ID (max 24 chars: letters, numbers, _, -).')
            }}
          </p>
        </div>

        <!-- Price, Status & Sort Order -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Giá Bán (VNĐ) *', 'Price (VND) *') }}
            </label>
            <input
              v-model.number="form.price"
              type="number"
              step="1000"
              min="2000"
              max="100000000"
              placeholder="85000"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-amber-400 font-mono font-bold focus:border-amber-400 focus:outline-none"
              required
            />
            <p class="text-[10px] text-zinc-500 font-mono mt-1">2.000 – 100.000.000 ₫</p>
          </div>

          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Trạng Thái Mở Bán', 'Listing Status') }}
            </label>
            <select
              v-model="form.status"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none"
            >
              <option value="active">{{ localeStore.t('Đang mở bán (ACTIVE)', 'Active (For Sale)') }}</option>
              <option value="hidden">{{ localeStore.t('Tạm ẩn (HIDDEN)', 'Hidden') }}</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Thứ Tự Hiển Thị', 'Sort Order') }}
            </label>
            <input
              v-model.number="form.sortOrder"
              type="number"
              step="1"
              placeholder="0"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 font-mono focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <!-- Description -->
        <div>
          <label class="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
            {{ localeStore.t('Mô Tả & Cốt Truyện Trang Phục *', 'Description & Lore *') }}
          </label>
          <textarea
            v-model="form.description"
            rows="3"
            required
            :placeholder="localeStore.t('Mô tả chất liệu, nguồn gốc và hiệu ứng ngoại trang nhân vật trong The Empty Room...', 'Describe material, origin and visual effects in The Empty Room...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none text-xs leading-relaxed"
          ></textarea>
        </div>

        <!-- IMPORT 1-4 HÌNH ẢNH TRANG PHỤC -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <label class="block text-xs font-mono uppercase text-zinc-400 font-bold">
              {{ localeStore.t('Hình Ảnh Minh Họa Trang Phục (1–4 ảnh) *', 'Skin Preview Images (1–4 images) *') }}
            </label>
            <span class="text-[11px] font-mono" :class="imageList.length === MAX_IMAGES ? 'text-amber-400 font-bold' : 'text-zinc-500'">
              {{ imageList.length }} / {{ MAX_IMAGES }}
            </span>
          </div>

          <!-- Input File Ẩn (Chọn nhiều ảnh) -->
          <input
            ref="fileInputRef"
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            multiple
            class="hidden"
            @change="handleFileChange"
          />

          <!-- Input File Ẩn (Đổi 1 ảnh cụ thể) -->
          <input
            ref="replaceInputRef"
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            class="hidden"
            @change="handleReplaceFileChange"
          />

          <!-- Lưới Preview Ảnh (tối đa 4 slot) -->
          <div v-if="imageList.length > 0" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div
              v-for="(imgUrl, idx) in imageList"
              :key="imgUrl + '-' + idx"
              class="bg-[#0c0e14] border rounded-lg overflow-hidden flex flex-col justify-between group"
              :class="idx === 0 ? 'border-amber-400/80 ring-1 ring-amber-400/30' : 'border-[#262c3b]'"
            >
              <!-- Thumbnail -->
              <div class="relative aspect-[3/4] bg-black flex items-center justify-center overflow-hidden">
                <img
                  :src="imgUrl"
                  :alt="`Skin preview ${idx + 1}`"
                  class="w-full h-full object-contain"
                  @error="handleSkinImageError"
                />

                <!-- Badge DEFAULT cho ảnh đầu tiên -->
                <span
                  v-if="idx === 0"
                  class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-black text-[9px] font-mono font-extrabold uppercase tracking-wider shadow"
                >
                  DEFAULT
                </span>
                <span
                  v-else
                  class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 border border-zinc-700 text-zinc-300 text-[9px] font-mono font-bold"
                >
                  #{{ idx + 1 }}
                </span>
              </div>

              <!-- Actions -->
              <div class="p-1.5 bg-[#141822] border-t border-[#222732] flex items-center justify-between gap-1">
                <button
                  v-if="idx > 0"
                  type="button"
                  @click="setAsDefaultImage(idx)"
                  class="p-1 rounded bg-[#181d28] hover:bg-amber-400/20 text-zinc-400 hover:text-amber-400 transition cursor-pointer"
                  :title="localeStore.t('Đặt làm ảnh chính (Default)', 'Set as default image')"
                >
                  <Star class="w-3.5 h-3.5" />
                </button>
                <span v-else class="text-[9px] font-mono text-amber-400 px-1 truncate">
                  {{ localeStore.t('Ảnh chính', 'Primary') }}
                </span>

                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    @click="triggerReplaceImage(idx)"
                    :disabled="isUploading"
                    class="p-1 rounded bg-[#181d28] hover:bg-[#262c3b] text-zinc-400 hover:text-sky-400 transition cursor-pointer disabled:opacity-50"
                    :title="localeStore.t('Đổi ảnh', 'Replace image')"
                  >
                    <RefreshCw class="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    @click="removeImageAt(idx)"
                    :disabled="isUploading"
                    class="p-1 rounded bg-red-950/40 hover:bg-red-900/60 text-red-400 transition cursor-pointer disabled:opacity-50"
                    :title="localeStore.t('Xóa ảnh', 'Remove image')"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Ô "+ Thêm ảnh" khi chưa đủ 4 ảnh -->
            <button
              v-if="imageList.length < MAX_IMAGES"
              type="button"
              @click="triggerFileInput"
              @dragover.prevent="isDragging = true"
              @dragleave.prevent="isDragging = false"
              @drop.prevent="handleDrop"
              :disabled="isUploading"
              class="aspect-[3/4] border-2 border-dashed rounded-lg p-3 flex flex-col items-center justify-center text-center gap-2 transition cursor-pointer disabled:opacity-50"
              :class="isDragging ? 'border-amber-400 bg-amber-400/10' : 'border-[#262c3b] bg-[#0c0e14] hover:border-amber-400/60 hover:bg-[#121620]'"
            >
              <Loader2 v-if="isUploading" class="w-6 h-6 text-amber-400 animate-spin" />
              <Plus v-else class="w-6 h-6 text-amber-400" />
              <span class="text-[11px] font-mono text-zinc-300 font-semibold">
                {{ localeStore.t(`Thêm ảnh (${imageList.length}/${MAX_IMAGES})`, `Add image (${imageList.length}/${MAX_IMAGES})`) }}
              </span>
            </button>
          </div>

          <!-- Khi Chưa Có Ảnh Nào: Vùng Drag & Drop Hoặc Click Upload -->
          <div
            v-else
            @click="triggerFileInput"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
            class="border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-2 group"
            :class="isDragging ? 'border-amber-400 bg-amber-400/10' : 'border-[#262c3b] bg-[#0c0e14] hover:border-amber-400/60 hover:bg-[#121620]'"
          >
            <div class="w-10 h-10 rounded-full bg-[#181d28] border border-[#2b3345] flex items-center justify-center text-zinc-400 group-hover:text-amber-400 group-hover:border-amber-400/40 transition">
              <Loader2 v-if="isUploading" class="w-5 h-5 text-amber-400 animate-spin" />
              <UploadCloud v-else class="w-5 h-5" />
            </div>
            <div>
              <span class="text-xs font-bold text-zinc-200 group-hover:text-amber-400 transition block">
                {{ localeStore.t('Bấm để chọn 1–4 ảnh hoặc kéo thả vào đây', 'Click to select 1–4 images or drag & drop here') }}
              </span>
              <span class="text-[11px] text-zinc-500 font-mono mt-0.5 block">
                {{ localeStore.t('Ảnh đầu tiên sẽ là ảnh DEFAULT. Hỗ trợ PNG, JPG, WEBP (Tối đa 10MB/ảnh)', 'First image is DEFAULT. Supports PNG, JPG, WEBP (Max 10MB/image)') }}
              </span>
            </div>
          </div>

          <!-- Thông báo khi đã đủ 4/4 ảnh -->
          <p v-if="imageList.length === MAX_IMAGES" class="text-[11px] font-mono text-amber-400/90">
            {{ localeStore.t('Đã đạt giới hạn 4/4 hình ảnh. Xóa hoặc đổi ảnh hiện có nếu muốn thay thế.', 'Reached 4/4 images limit. Remove or replace an existing image to change.') }}
          </p>
        </div>
      </form>

      <!-- Footer -->
      <div class="p-4 border-t border-[#222732] bg-[#141822] flex items-center justify-end gap-3">
        <button
          type="button"
          :disabled="isSaving"
          @click="emit('close')"
          class="px-4 py-2 rounded text-xs font-mono text-zinc-400 hover:text-white hover:bg-[#1f2533] transition-colors cursor-pointer disabled:opacity-50"
        >
          {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
        </button>
        <button
          type="button"
          @click="handleSave"
          :disabled="isUploading || isSaving"
          class="px-5 py-2 rounded text-xs font-mono font-bold bg-amber-400 text-black hover:bg-amber-300 transition-colors flex items-center gap-1.5 shadow-md shadow-amber-400/20 cursor-pointer disabled:opacity-50"
        >
          <Loader2 v-if="isSaving" class="w-3.5 h-3.5 animate-spin" />
          <Save v-else class="w-3.5 h-3.5" />
          <span>
            {{
              isSaving
                ? localeStore.t('Đang lưu...', 'Saving...')
                : item
                  ? localeStore.t('Lưu Thay Đổi', 'Save Changes')
                  : localeStore.t('Thêm Trang Phục Mới', 'Add New Skin')
            }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
