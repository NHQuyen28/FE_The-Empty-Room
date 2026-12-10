<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  X,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Edit,
  Tag
} from 'lucide-vue-next'
import type { AdminStoreItem } from '../../types/admin'
import { formatVND } from '../../utils/formatters'
import { getSkinImages, handleSkinImageError } from '../../utils/skinImages'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps<{
  isOpen: boolean
  item: AdminStoreItem | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'edit', item: AdminStoreItem): void
}>()

const activeImageIndex = ref(0)

const images = computed(() => getSkinImages(props.item))
const currentImage = computed(() => images.value[activeImageIndex.value] || '')

watch(
  () => [props.item, props.isOpen],
  () => {
    activeImageIndex.value = 0
  }
)

const prevImage = () => {
  if (images.value.length <= 1) return
  activeImageIndex.value = (activeImageIndex.value - 1 + images.value.length) % images.value.length
}

const nextImage = () => {
  if (images.value.length <= 1) return
  activeImageIndex.value = (activeImageIndex.value + 1) % images.value.length
}

const selectImage = (index: number) => {
  if (index >= 0 && index < images.value.length) {
    activeImageIndex.value = index
  }
}

const handleKeydown = (e: KeyboardEvent) => {
  if (!props.isOpen || !props.item) return
  if (e.key === 'Escape') {
    emit('close')
    return
  }
  if (images.value.length <= 1) return
  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prevImage()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    nextImage()
  }
}

const handleEditClick = () => {
  if (!props.item) return
  const target = props.item
  emit('close')
  emit('edit', target)
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen && item"
      class="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      @click.self="emit('close')"
    >
      <div
        class="bg-[#11141c] border border-[#262c3b] rounded-lg w-full max-w-[94vw] sm:max-w-lg md:max-w-xl shadow-2xl shadow-black overflow-hidden flex flex-col max-h-[90dvh]"
      >
        <!-- Header -->
        <div class="p-3.5 sm:p-4 border-b border-[#222732] bg-[#151922] flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h3 class="font-bold text-sm sm:text-base text-white truncate">
              {{ item.name }}
            </h3>
            <div class="flex items-center gap-2 mt-0.5">
              <span class="text-[11px] font-mono text-amber-400 flex items-center gap-1">
                <Tag class="w-3 h-3" />
                {{ item.itemKey }}
              </span>
              <span
                :class="[
                  'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border',
                  item.status === 'active'
                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/50'
                    : 'bg-zinc-800/80 text-zinc-400 border-zinc-700/50'
                ]"
              >
                {{ item.status === 'active' ? localeStore.t('ĐANG BÁN', 'ACTIVE') : localeStore.t('TẠM ẨN', 'HIDDEN') }}
              </span>
            </div>
          </div>

          <button
            type="button"
            @click="emit('close')"
            class="p-1.5 text-zinc-400 hover:text-white hover:bg-[#202736] rounded transition-colors cursor-pointer shrink-0"
            :title="localeStore.t('Đóng (ESC)', 'Close (ESC)')"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Body -->
        <div class="p-3.5 sm:p-5 overflow-y-auto space-y-3.5 sm:space-y-4">
          <!-- Image Carousel -->
          <div class="space-y-2">
            <div class="w-full bg-[#090b10] border border-[#222732] rounded-lg flex items-center justify-center relative overflow-hidden p-2 h-[38vh] sm:h-[42vh] min-h-[200px] max-h-[380px] select-none">
              <img
                v-if="currentImage"
                :key="currentImage"
                :src="currentImage"
                :alt="item.name"
                class="max-w-full max-h-full w-auto h-auto object-contain mx-auto"
                @error="handleSkinImageError"
              />
              <div v-else class="flex flex-col items-center justify-center p-6 text-center space-y-2 text-zinc-500">
                <ImageIcon class="w-10 h-10 text-zinc-600" />
                <span class="text-xs font-mono">{{ item.imagePlaceholderText || item.name }}</span>
              </div>

              <!-- Default Badge on first image -->
              <span
                v-if="currentImage && activeImageIndex === 0"
                class="absolute top-2 left-2 px-2 py-0.5 rounded bg-amber-400 text-black text-[10px] font-mono font-extrabold uppercase tracking-wider shadow"
              >
                DEFAULT
              </span>

              <!-- Counter Badge -->
              <div
                v-if="images.length > 1"
                class="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/80 border border-[#2a3040] text-[10px] font-mono text-amber-400 font-bold"
              >
                {{ activeImageIndex + 1 }} / {{ images.length }}
              </div>

              <!-- Left / Right Arrows -->
              <button
                v-if="images.length > 1"
                type="button"
                @click="prevImage"
                class="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded bg-black/75 hover:bg-amber-400 hover:text-black border border-[#2a3040] text-white transition cursor-pointer shadow-lg"
                :title="localeStore.t('Ảnh trước (←)', 'Previous image (←)')"
              >
                <ChevronLeft class="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                v-if="images.length > 1"
                type="button"
                @click="nextImage"
                class="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded bg-black/75 hover:bg-amber-400 hover:text-black border border-[#2a3040] text-white transition cursor-pointer shadow-lg"
                :title="localeStore.t('Ảnh tiếp theo (→)', 'Next image (→)')"
              >
                <ChevronRight class="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            <!-- Thumbnail Strip -->
            <div v-if="images.length > 1" class="flex items-center justify-center gap-2">
              <button
                v-for="(imgUrl, idx) in images"
                :key="imgUrl + '-' + idx"
                type="button"
                @click="selectImage(idx)"
                class="w-10 h-10 sm:w-11 sm:h-11 rounded bg-black border overflow-hidden transition cursor-pointer shrink-0 flex items-center justify-center"
                :class="idx === activeImageIndex ? 'border-amber-400 ring-1 ring-amber-400' : 'border-[#262c3b] opacity-60 hover:opacity-100'"
                :title="`${localeStore.t('Ảnh', 'Image')} ${idx + 1}`"
              >
                <img :src="imgUrl" :alt="`${item.name} ${idx + 1}`" class="w-full h-full object-cover" @error="handleSkinImageError" />
              </button>
            </div>
          </div>

          <!-- Description -->
          <div class="space-y-1">
            <h4 class="text-base font-bold text-white">{{ item.name }}</h4>
            <p class="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {{ item.description || localeStore.t('Chưa có mô tả cho trang phục này.', 'No description provided for this skin.') }}
            </p>
          </div>

          <!-- Key Stats (Price, Sold, Revenue) - No Checkout -->
          <div class="grid grid-cols-3 gap-2.5 pt-3 border-t border-[#222732] font-mono">
            <div class="bg-[#0c0e14] border border-[#1f2533] rounded p-2.5">
              <span class="text-[10px] uppercase text-zinc-500 block">{{ localeStore.t('Đơn Giá', 'Price') }}</span>
              <span class="text-xs sm:text-sm font-bold text-amber-400">{{ formatVND(item.price) }}</span>
            </div>
            <div class="bg-[#0c0e14] border border-[#1f2533] rounded p-2.5">
              <span class="text-[10px] uppercase text-zinc-500 block">{{ localeStore.t('Đã Bán', 'Sold') }}</span>
              <span class="text-xs sm:text-sm font-bold text-white">{{ item.salesCount ?? 0 }}</span>
            </div>
            <div class="bg-[#0c0e14] border border-[#1f2533] rounded p-2.5">
              <span class="text-[10px] uppercase text-zinc-500 block">{{ localeStore.t('Doanh Thu', 'Revenue') }}</span>
              <span class="text-xs sm:text-sm font-bold text-emerald-400">{{ formatVND(item.revenue ?? 0) }}</span>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="p-3.5 sm:p-4 border-t border-[#222732] bg-[#141822] flex items-center justify-end gap-2.5">
          <button
            type="button"
            @click="emit('close')"
            class="px-4 py-2 rounded text-xs font-mono text-zinc-300 hover:text-white bg-[#1c2230] hover:bg-[#262c3b] transition-colors cursor-pointer"
          >
            {{ localeStore.t('Đóng', 'Close') }}
          </button>
          <button
            type="button"
            @click="handleEditClick"
            class="px-4 py-2 rounded text-xs font-mono font-bold bg-amber-400 text-black hover:bg-amber-300 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Edit class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('Chỉnh Sửa', 'Edit Skin') }}</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
