<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Image as ImageIcon, ShieldCheck, ChevronLeft, ChevronRight, Loader2 } from 'lucide-vue-next'
import RetroModal from '../common/RetroModal.vue'
import { formatVND } from '../../utils/formatters'
import { getSkinImages, handleSkinImageError } from '../../utils/skinImages'
import { useLocaleStore } from '../../stores/locale'
import { isTextTranslating } from '../../utils/autoTranslate'
import type { CheckoutPayload } from '../../types/store'

export interface InspectorData {
  title: string
  subtitle?: string
  price: number
  originalPrice?: number
  description: string
  rawTitle?: string
  rawDescription?: string
  imageNote: string
  imageUrl?: string
  imageUrls?: string[]
  owned?: boolean
  version?: number | null
  updatedAt?: string | null
}

const localeStore = useLocaleStore()

const props = defineProps<{
  inspector: InspectorData | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'buy', payload: CheckoutPayload): void
}>()

const activeImageIndex = ref(0)

const images = computed(() => getSkinImages(props.inspector))

const currentImage = computed(() => images.value[activeImageIndex.value] || '')

const isTranslating = computed(() => {
  if (!props.inspector) return false
  return (
    isTextTranslating(props.inspector.rawTitle || props.inspector.title, localeStore.locale) ||
    isTextTranslating(props.inspector.rawDescription || props.inspector.description, localeStore.locale)
  )
})

watch(
  () => props.inspector?.subtitle,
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
  if (!props.inspector || images.value.length <= 1) return
  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prevImage()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    nextImage()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

const handleProceedToCheckout = () => {
  if (!props.inspector || props.inspector.owned) return
  const current = props.inspector
  emit('close')
  emit('buy', {
    id: 'inspect-' + Date.now(),
    itemKey: current.subtitle || 'ITEM',
    name: current.title,
    rawName: current.rawTitle,
    price: current.price,
    description: current.description,
    rawDescription: current.rawDescription,
    imagePlaceholderText: current.imageNote,
    imageUrl: images.value[0] || current.imageUrl,
    version: current.version ?? null,
    updatedAt: current.updatedAt || null
  })
}
</script>

<template>
  <RetroModal 
    :is-open="!!inspector" 
    :title="inspector?.title || localeStore.t('CHI TIẾT VẬT PHẨM', 'ITEM DETAILS')"
    max-width="max-w-[94vw] sm:max-w-lg md:max-w-xl"
    @close="emit('close')"
  >
    <div v-if="inspector" class="space-y-3.5 sm:space-y-4 text-xs font-mono">
      <!-- Artwork Image Slider -->
      <div class="space-y-2">
        <div class="w-full bg-black/95 border border-backrooms-border flex items-center justify-center relative overflow-hidden p-2 h-[38vh] sm:h-[42vh] min-h-[200px] max-h-[380px] select-none">
          <img 
            v-if="currentImage"
            :key="currentImage"
            :src="currentImage"
            :alt="inspector.title"
            class="max-w-full max-h-full w-auto h-auto object-contain mx-auto shadow-2xl animate-load-image"
            @error="handleSkinImageError"
          />
          <template v-else>
            <div class="flex flex-col items-center justify-center p-6 text-center space-y-2">
              <ImageIcon class="w-10 h-10 text-backrooms-yellow/60" />
              <span class="text-xs sm:text-sm font-bold text-backrooms-yellow p-2 text-center">{{ inspector.imageNote }}</span>
            </div>
          </template>

          <!-- Image Counter Badge -->
          <div
            v-if="images.length > 1"
            class="absolute top-2 right-2 px-2 py-0.5 bg-black/80 border border-backrooms-border text-[10px] font-mono text-backrooms-yellow font-bold"
          >
            {{ activeImageIndex + 1 }} / {{ images.length }}
          </div>

          <!-- Left / Right Arrows -->
          <button
            v-if="images.length > 1"
            type="button"
            @click="prevImage"
            class="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/75 hover:bg-backrooms-yellow hover:text-black border border-backrooms-border text-white transition cursor-pointer shadow-lg"
            :title="localeStore.t('Ảnh trước (←)', 'Previous image (←)')"
          >
            <ChevronLeft class="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            v-if="images.length > 1"
            type="button"
            @click="nextImage"
            class="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/75 hover:bg-backrooms-yellow hover:text-black border border-backrooms-border text-white transition cursor-pointer shadow-lg"
            :title="localeStore.t('Ảnh tiếp theo (→)', 'Next image (→)')"
          >
            <ChevronRight class="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <!-- Thumbnail / Dot Navigation -->
        <div v-if="images.length > 1" class="flex items-center justify-center gap-2">
          <button
            v-for="(imgUrl, idx) in images"
            :key="imgUrl + '-' + idx"
            type="button"
            @click="selectImage(idx)"
            class="w-10 h-10 sm:w-11 sm:h-11 bg-black border overflow-hidden transition cursor-pointer shrink-0 flex items-center justify-center"
            :class="idx === activeImageIndex ? 'border-backrooms-yellow ring-1 ring-backrooms-yellow' : 'border-backrooms-border opacity-60 hover:opacity-100'"
            :title="localeStore.t(`Ảnh ${idx + 1}`, `Image ${idx + 1}`)"
          >
            <img :src="imgUrl" :alt="`${inspector.title} ${idx + 1}`" class="w-full h-full object-cover" @error="handleSkinImageError" />
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <div class="flex items-start justify-between gap-3">
          <h3 class="text-base sm:text-lg font-bold text-white font-classic">{{ inspector.title }}</h3>

          <span
            v-if="isTranslating"
            class="inline-flex items-center gap-1 px-2 py-0.5 border border-backrooms-yellow/50 bg-backrooms-yellow/10 text-backrooms-yellow text-[10px] font-mono uppercase shrink-0"
          >
            <Loader2 class="w-3 h-3 animate-spin" />
            <span>{{ localeStore.t('ĐANG DỊCH...', 'TRANSLATING...') }}</span>
          </span>
        </div>
        <p class="text-gray-300 font-sans leading-relaxed text-xs sm:text-sm">{{ inspector.description }}</p>
      </div>

      <!-- Bottom Price & Checkout CTA -->
      <div class="pt-3 border-t border-backrooms-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <span v-if="inspector.originalPrice" class="text-[11px] text-red-400 line-through block font-mono">
            {{ formatVND(inspector.originalPrice) }}
          </span>
          <span class="text-sm sm:text-base font-bold text-backrooms-yellow font-mono">
            {{ formatVND(inspector.price) }}
          </span>
        </div>

        <div
          v-if="inspector.owned"
          class="px-3.5 py-2 bg-emerald-950/90 border border-emerald-500/80 text-emerald-300 font-bold font-mono text-[11px] sm:text-xs uppercase tracking-wider flex items-center gap-2 select-none"
        >
          <ShieldCheck class="w-4 h-4" />
          <span>{{ localeStore.t('ĐÃ SỞ HỮU TRONG TỦ ĐỒ', 'OWNED IN INVENTORY') }}</span>
        </div>
        <button 
          v-else
          @click="handleProceedToCheckout"
          class="px-4 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold font-mono text-[11px] sm:text-xs uppercase tracking-wider transition cursor-pointer shadow"
        >
          {{ localeStore.t('TIẾN HÀNH THANH TOÁN', 'PROCEED TO CHECKOUT') }}
        </button>
      </div>
    </div>
  </RetroModal>
</template>
