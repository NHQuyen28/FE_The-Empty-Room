<script setup lang="ts">
import { computed } from 'vue'
import { 
  ArrowLeft, 
  User, 
  Calendar,
  Loader2
} from 'lucide-vue-next'
import { marked } from 'marked'
import type { NewsPost } from '../../types/news'
import { getNewsCategoryBadge, formatDate } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'
import { localizeNewsPost } from '../../data/samples/translations'
import { getTranslatedHtml, isHtmlTranslating, isTextTranslating } from '../../utils/autoTranslate'
import { sanitizeHtml } from '../../utils/sanitizeHtml'

const localeStore = useLocaleStore()

const props = withDefaults(
  defineProps<{
    post: NewsPost
    showBackButton?: boolean
  }>(),
  {
    showBackButton: true
  }
)

const emit = defineEmits<{
  (e: 'back'): void
}>()

const localizedPost = computed(() => localizeNewsPost(props.post, localeStore.locale))

const rawBodyHtml = computed(() => {
  if (!localizedPost.value.bodyText) return ''
  return marked.parse(localizedPost.value.bodyText) as string
})

const parsedBodyText = computed(() => {
  if (!rawBodyHtml.value) return ''
  return sanitizeHtml(getTranslatedHtml(rawBodyHtml.value, localeStore.locale))
})

const isTranslating = computed(() => {
  return (
    isHtmlTranslating(rawBodyHtml.value, localeStore.locale) ||
    isTextTranslating(props.post.title, localeStore.locale) ||
    isTextTranslating(props.post.summary, localeStore.locale)
  )
})

const displayDate = computed(() => {
  return formatDate(localizedPost.value.createdAt, '')
})
</script>

<template>
  <article class="border-2 border-backrooms-border bg-backrooms-surface p-6 sm:p-8 space-y-8 animate-in fade-in duration-200 shadow-2xl font-terminal">
    <!-- Nút quay lại đầu bài -->
    <div v-if="showBackButton || isTranslating" class="flex flex-wrap items-center justify-between gap-3">
      <button 
        v-if="showBackButton"
        @click="emit('back')"
        class="px-4 py-1.5 bg-[#ece9d8] text-black font-bold text-xs uppercase border-t border-l border-white border-b border-r border-black hover:bg-white active:translate-y-0.5 transition flex items-center gap-1.5 shadow cursor-pointer"
      >
        <ArrowLeft class="w-3.5 h-3.5 text-backrooms-rec" />
        <span>{{ localeStore.t('QUAY LẠI TẤT CẢ BẢN TIN', 'BACK TO ALL NEWS') }}</span>
      </button>

      <span
        v-if="isTranslating"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 border border-backrooms-yellow/50 bg-backrooms-yellow/10 text-backrooms-yellow text-[10px] font-mono uppercase tracking-wider ml-auto"
      >
        <Loader2 class="w-3 h-3 animate-spin" />
        <span>{{ localeStore.t('ĐANG DỊCH NỘI DUNG...', 'TRANSLATING CONTENT...') }}</span>
      </span>
    </div>

    <!-- Tiêu đề & Thông tin Meta -->
    <div class="space-y-4 border-b border-backrooms-border pb-6">
      <div class="flex flex-wrap items-center gap-2">
        <span 
          class="px-2.5 py-1 text-[10px] font-mono font-bold border uppercase"
          :class="getNewsCategoryBadge(localizedPost.category).bg"
        >
          {{ getNewsCategoryBadge(localizedPost.category).label }}
        </span>
      </div>

      <h1 class="text-2xl sm:text-4xl font-classic font-bold text-white tracking-wide leading-tight">
        {{ localizedPost.title }}
      </h1>

      <!-- Meta Tác giả, Ngày tháng, Lượt xem -->
      <div class="flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-mono text-gray-400 pt-2 border-t border-backrooms-border/60">
        <div class="flex items-center gap-1.5">
          <User class="w-3.5 h-3.5 text-backrooms-yellow" />
          <span class="text-white">{{ localizedPost.author }}</span>
          <span class="text-gray-500">({{ localizedPost.authorRole }})</span>
        </div>

        <div class="flex items-center gap-1.5">
          <Calendar class="w-3.5 h-3.5 text-gray-400" />
          <span>{{ displayDate }}</span>
        </div>
      </div>
    </div>

    <!-- KHUNG HÌNH ẢNH BANNER BÀI VIẾT -->
    <div 
      v-if="localizedPost.imageUrl"
      class="w-full h-48 sm:h-72 border-2 border-backrooms-border bg-black/80 flex flex-col items-center justify-center relative overflow-hidden shadow-inner"
    >
      <img 
        :src="localizedPost.imageUrl"
        :alt="localizedPost.title"
        loading="eager"
        decoding="async"
        class="w-full h-full object-cover animate-load-image"
      />
    </div>

    <!-- Tóm tắt mở đầu -->
    <div v-if="localizedPost.summary" class="border-l-4 border-backrooms-yellow bg-backrooms-dark p-4 font-mono text-xs sm:text-sm text-gray-200 leading-relaxed">
      {{ localizedPost.summary }}
    </div>

    <!-- NỘI DUNG MARKDOWN NGUYÊN BẢN TỪ BACKEND -->
    <div 
      v-if="localizedPost.bodyText" 
      class="markdown-content text-xs sm:text-sm font-sans leading-relaxed text-gray-300 space-y-4"
      v-html="parsedBodyText"
    ></div>
  </article>
</template>
