<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Image as ImageIcon,
  AlertTriangle,
  Eye,
  Columns,
  Edit3,
  X,
  Plus,
  UploadCloud,
  Trash2,
  RefreshCw
} from 'lucide-vue-next'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { getApiBaseUrl } from '../../utils/env'
import { validateUploadImageFile, getApiErrorMessage } from '../../utils/apiErrors'
import { escapeHtmlAttr, isSafeUrl, sanitizeHtml } from '../../utils/sanitizeHtml'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const localeStore = useLocaleStore()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const previewRef = ref<HTMLDivElement | null>(null)
const viewMode = ref<'edit' | 'split' | 'preview'>('split')

const handleTextareaScroll = () => {
  const textarea = textareaRef.value
  const preview = previewRef.value
  if (!textarea || !preview || viewMode.value !== 'split') return
  const maxScroll = textarea.scrollHeight - textarea.clientHeight
  if (maxScroll <= 0) return
  const ratio = textarea.scrollTop / maxScroll
  preview.scrollTop = ratio * (preview.scrollHeight - preview.clientHeight)
}

// State modal chèn hình ảnh
const isImageModalOpen = ref(false)
const imageUrl = ref('')
const imageCaption = ref('')
const imageError = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)

const openImageModal = () => {
  imageUrl.value = ''
  imageCaption.value = ''
  imageError.value = ''
  isImageModalOpen.value = true
}

const handleFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files[0]) {
    processImageFile(target.files[0])
  }
}

const handleDrop = (e: DragEvent) => {
  isDragging.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
    processImageFile(e.dataTransfer.files[0])
  }
}

const processImageFile = async (file: File) => {
  const validationErr = validateUploadImageFile(file, localeStore.locale)
  if (validationErr) {
    imageError.value = validationErr
    return
  }

  // Tự động điền caption bằng tên file nếu chưa có
  if (!imageCaption.value.trim()) {
    const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name
    imageCaption.value = nameWithoutExt
  }

  try {
    const res = await adminService.uploadImage(file)
    if (res.data?.url) {
      const baseUrl = getApiBaseUrl()
      imageUrl.value = res.data.url.startsWith('http') ? res.data.url : `${baseUrl}${res.data.url}`
      imageError.value = ''
      return
    }
    imageError.value = localeStore.t('Máy chủ không trả về đường dẫn hình ảnh.', 'Server did not return an image URL.')
  } catch (err) {
    console.error('Upload ảnh lên server thất bại:', err)
    imageError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể tải ảnh lên máy chủ. Vui lòng kiểm tra định dạng (PNG/JPG/WEBP) và kích thước <= 10MB.',
      'Failed to upload image. Please check format (PNG/JPG/WEBP) and size <= 10MB.'
    )
  }
}

const triggerFileInput = () => {
  fileInputRef.value?.click()
}

const removeImage = () => {
  imageUrl.value = ''
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const insertText = (prefix: string, suffix = '') => {
  const textarea = textareaRef.value
  if (!textarea) return

  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const text = textarea.value
  const selected = text.substring(start, end)

  const placeholder = localeStore.t('nội dung', 'content')
  const replacement = prefix + (selected || placeholder) + suffix
  const newValue = text.substring(0, start) + replacement + text.substring(end)

  emit('update:modelValue', newValue)

  setTimeout(() => {
    textarea.focus()
    textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selected ? selected.length : placeholder.length))
  }, 50)
}

const handleInsertImage = () => {
  if (!imageUrl.value.trim()) {
    imageError.value = localeStore.t('Vui lòng tải lên hình ảnh trước khi chèn.', 'Please upload an image before inserting.')
    return
  }

  const caption = imageCaption.value.trim() || localeStore.t('Hình ảnh minh họa', 'Illustration image')
  const markdownImage = `\n\n![${caption}](${imageUrl.value.trim()})\n\n`

  const textarea = textareaRef.value
  if (textarea) {
    const start = textarea.selectionStart
    const text = textarea.value
    const newValue = text.substring(0, start) + markdownImage + text.substring(start)
    emit('update:modelValue', newValue)
  } else {
    emit('update:modelValue', props.modelValue + markdownImage)
  }

  isImageModalOpen.value = false
}

// Chuyển đổi Markdown cơ bản sang HTML trực quan
const renderedHtml = computed(() => {
  if (!props.modelValue) return `<p class="text-zinc-500 italic">${localeStore.t('Chưa có nội dung bài viết...', 'No post content yet...')}</p>`

  let text = props.modelValue

  // Encode HTML cơ bản (bao gồm dấu nháy kép/đơn để chống attribute injection)
  text = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

  // Hình ảnh: ![caption](url) — chỉ cho phép URL an toàn (http/https/relative)
  text = text.replace(/!\[(.*?)\]\((.*?)\)/g, (_match, caption, rawUrl) => {
    const cleanUrl = String(rawUrl || '').replace(/&quot;|&#39;/g, '').trim()
    if (!isSafeUrl(cleanUrl)) {
      return `<span class="text-xs font-mono text-rose-400">[${localeStore.t('URL hình ảnh không hợp lệ', 'Invalid image URL')}]</span>`
    }
    const safeSrc = escapeHtmlAttr(cleanUrl)
    return `<figure class="my-5 p-2.5 bg-[#0c0e14] border border-[#222732] rounded-lg overflow-hidden group">
      <img src="${safeSrc}" alt="${caption}" class="w-full max-h-[380px] object-cover rounded border border-[#1b202c]" />
      <figcaption class="text-center text-xs text-amber-400 font-mono mt-2 tracking-wide flex items-center justify-center gap-1.5">
        <span class="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"></span>
        <span>${caption}</span>
      </figcaption>
    </figure>`
  })

  // Cảnh báo: [CẢNH BÁO: ...]
  text = text.replace(/\[CẢNH BÁO:(.*?)\]/g, (_match, warn) => {
    return `<div class="p-3 my-3 bg-red-950/60 border border-red-700/60 rounded text-red-300 text-xs font-mono flex items-start gap-2">
      <span class="font-bold text-red-400 shrink-0">⚠️ CẢNH BÁO:</span>
      <span>${warn}</span>
    </div>`
  })

  // Headings
  text = text.replace(/^### (.*$)/gim, '<h3 class="text-base font-bold text-amber-300 mt-4 mb-2">$1</h3>')
  text = text.replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold text-amber-400 mt-5 mb-2.5 border-b border-[#222732] pb-1">$1</h2>')
  text = text.replace(/^# (.*$)/gim, '<h1 class="text-xl font-bold text-white mt-6 mb-3">$1</h1>')

  // Bold & Italic
  text = text.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
  text = text.replace(/\*(.*?)\*/g, '<em class="italic text-zinc-300">$1</em>')

  // Blockquote: > text
  text = text.replace(/^> (.*$)/gim, '<blockquote class="border-l-2 border-amber-400 pl-3 py-1 my-3 italic text-zinc-400 bg-[#141822]">$1</blockquote>')

  // Code: `code`
  text = text.replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 bg-[#181d28] border border-[#2a3040] text-amber-300 font-mono text-xs rounded">$1</code>')

  // Lists: - item
  text = text.replace(/^\s*-\s+(.*$)/gim, '<li class="ml-4 list-disc text-zinc-300">$1</li>')

  // Paragraphs & line breaks
  text = text.replace(/\n\n+/g, '</p><p class="mb-3 text-zinc-300 leading-relaxed text-sm break-words">')
  text = text.replace(/\n/g, '<br />')
  text = '<p class="mb-3 text-zinc-300 leading-relaxed text-sm break-words">' + text + '</p>'

  return sanitizeHtml(text)
})
</script>

<template>
  <div class="border border-[#222732] rounded-lg bg-[#11141c] overflow-hidden flex flex-col shadow-lg shadow-black/40">
    <!-- Toolbar Soạn Thảo -->
    <div class="p-2 sm:p-2.5 bg-[#151922] border-b border-[#222732] flex flex-wrap items-center justify-between gap-2">
      <!-- Nhóm công cụ định dạng văn bản -->
      <div class="flex flex-wrap items-center gap-1">
        <button
          type="button"
          @click="insertText('**', '**')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('In đậm (Bold)', 'Bold')"
        >
          <Bold class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="insertText('*', '*')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('In nghiêng (Italic)', 'Italic')"
        >
          <Italic class="w-4 h-4" />
        </button>

        <span class="w-px h-4 bg-[#262c3b] mx-1"></span>

        <button
          type="button"
          @click="insertText('# ')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Tiêu đề H1', 'Heading 1')"
        >
          <Heading1 class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="insertText('## ')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Tiêu đề H2', 'Heading 2')"
        >
          <Heading2 class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="insertText('### ')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Tiêu đề H3', 'Heading 3')"
        >
          <Heading3 class="w-4 h-4" />
        </button>

        <span class="w-px h-4 bg-[#262c3b] mx-1"></span>

        <button
          type="button"
          @click="insertText('- ')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Danh sách gạch đầu dòng', 'Bulleted list')"
        >
          <List class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="insertText('1. ')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Danh sách đánh số', 'Numbered list')"
        >
          <ListOrdered class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="insertText('> ')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Trích dẫn (Quote)', 'Blockquote')"
        >
          <Quote class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="insertText('[CẢNH BÁO: ', ']')"
          class="p-1.5 rounded hover:bg-[#202736] text-red-400 hover:text-red-300 transition"
          :title="localeStore.t('Khối cảnh báo nguy hiểm SCP', 'SCP Warning callout')"
        >
          <AlertTriangle class="w-4 h-4" />
        </button>

        <button
          type="button"
          @click="insertText('`', '`')"
          class="p-1.5 rounded hover:bg-[#202736] text-zinc-400 hover:text-white transition"
          :title="localeStore.t('Mã code inline', 'Inline code')"
        >
          <Code class="w-4 h-4" />
        </button>

        <span class="w-px h-4 bg-[#262c3b] mx-1"></span>

        <!-- NÚT CHÈN HÌNH ẢNH (Quan trọng theo yêu cầu User) -->
        <button
          type="button"
          @click="openImageModal"
          class="px-2.5 py-1 rounded bg-amber-400/10 border border-amber-400/30 text-amber-400 hover:bg-amber-400/20 text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          :title="localeStore.t('Chèn hình ảnh vào bài viết', 'Insert image into post')"
        >
          <ImageIcon class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Chèn Hình Ảnh', 'Insert Image') }}</span>
        </button>
      </div>

      <!-- Chuyển đổi chế độ hiển thị (Edit / Split / Preview) -->
      <div class="flex items-center bg-[#0c0e14] border border-[#262c3b] rounded p-0.5 text-xs font-mono">
        <button
          type="button"
          @click="viewMode = 'edit'"
          :class="[
            'px-2 py-1 rounded flex items-center gap-1 transition',
            viewMode === 'edit' ? 'bg-[#262c3b] text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'
          ]"
          :title="localeStore.t('Chỉ mở khung soạn thảo', 'Editor only')"
        >
          <Edit3 class="w-3.5 h-3.5" />
          <span class="hidden sm:inline">{{ localeStore.t('Soạn thảo', 'Edit') }}</span>
        </button>

        <button
          type="button"
          @click="viewMode = 'split'"
          :class="[
            'px-2 py-1 rounded flex items-center gap-1 transition',
            viewMode === 'split' ? 'bg-[#262c3b] text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'
          ]"
          :title="localeStore.t('Mở song song soạn thảo & xem trước', 'Split editor & preview')"
        >
          <Columns class="w-3.5 h-3.5" />
          <span class="hidden sm:inline">{{ localeStore.t('Song song', 'Split') }}</span>
        </button>

        <button
          type="button"
          @click="viewMode = 'preview'"
          :class="[
            'px-2 py-1 rounded flex items-center gap-1 transition',
            viewMode === 'preview' ? 'bg-[#262c3b] text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-300'
          ]"
          :title="localeStore.t('Chỉ mở khung xem trước', 'Preview only')"
        >
          <Eye class="w-3.5 h-3.5" />
          <span class="hidden sm:inline">{{ localeStore.t('Xem trước', 'Preview') }}</span>
        </button>
      </div>
    </div>

    <!-- Khung Nội Dung (Textarea + Live Preview) -->
    <div class="grid grid-cols-1 divide-y lg:divide-y-0 lg:divide-x divide-[#222732]" :class="{ 'lg:grid-cols-2': viewMode === 'split' }">
      <!-- 1. Text Editor Area -->
      <div
        v-show="viewMode === 'edit' || viewMode === 'split'"
        class="p-4 flex flex-col bg-[#0e1118]"
        style="height: 480px;"
      >
        <textarea
          ref="textareaRef"
          :value="modelValue"
          @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
          @scroll="handleTextareaScroll"
          rows="18"
          :placeholder="localeStore.t('Nhập nội dung bài viết bằng Markdown...\nSử dụng nút [Chèn Hình Ảnh] để chèn hình minh họa trực tiếp.', 'Write post content in Markdown...\nUse [Insert Image] to embed images directly.')"
          class="w-full h-full flex-1 bg-transparent text-zinc-200 placeholder-zinc-600 focus:outline-none resize-none overflow-y-auto font-mono text-xs leading-relaxed break-words"
        ></textarea>
      </div>

      <!-- 2. Live Preview Area -->
      <div
        ref="previewRef"
        v-show="viewMode === 'preview' || viewMode === 'split'"
        class="p-4 bg-[#0a0c10] overflow-y-auto border-l border-[#1a1f2c]"
        style="height: 480px;"
      >
        <div class="prose prose-invert max-w-none text-zinc-300 text-sm break-words [overflow-wrap:anywhere]" v-html="renderedHtml"></div>
      </div>
    </div>

    <!-- Mini Modal Chèn Hình Ảnh -->
    <div
      v-if="isImageModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div class="bg-[#141822] border border-[#2a3040] rounded-lg max-w-md w-full p-5 shadow-2xl shadow-black space-y-4">
        <div class="flex items-center justify-between border-b border-[#222732] pb-3">
          <h4 class="font-bold text-white text-sm flex items-center gap-2">
            <ImageIcon class="w-4 h-4 text-amber-400" />
            <span>{{ localeStore.t('Chèn Hình Ảnh Vào Bài Viết', 'Insert Image Into Post') }}</span>
          </h4>
          <button @click="isImageModalOpen = false" class="text-zinc-400 hover:text-white p-1">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div v-if="imageError" class="p-2.5 bg-red-950/60 border border-red-700/50 rounded text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle class="w-4 h-4 shrink-0" />
          <span>{{ imageError }}</span>
        </div>

        <!-- Input File Ẩn -->
        <input
          ref="fileInputRef"
          type="file"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          class="hidden"
          @change="handleFileChange"
        />

        <!-- TẢI ẢNH LÊN TỪ THIẾT BỊ -->
        <div>
          <!-- Khi Đã Có Ảnh -->
          <div v-if="imageUrl" class="p-3 bg-[#0c0e14] border border-[#262c3b] rounded-lg space-y-2.5">
            <div class="relative w-full max-h-40 rounded overflow-hidden bg-black border border-[#222732] flex items-center justify-center">
              <img
                :src="imageUrl"
                :alt="imageCaption || 'Uploaded image'"
                class="w-full h-36 object-contain"
              />
            </div>

            <div class="flex items-center justify-between font-mono text-xs">
              <span class="text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>{{ localeStore.t('ĐÃ CHỌN ẢNH THÀNH CÔNG', 'IMAGE SELECTED') }}</span>
              </span>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="triggerFileInput"
                  class="px-2 py-1 bg-[#181d28] hover:bg-[#202736] border border-[#2b3345] text-zinc-200 text-xs rounded transition flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw class="w-3 h-3 text-amber-400" />
                  <span>{{ localeStore.t('Đổi Ảnh', 'Change') }}</span>
                </button>

                <button
                  type="button"
                  @click="removeImage"
                  class="px-2 py-1 bg-red-950/40 hover:bg-red-900/60 border border-red-800/40 text-red-300 text-xs rounded transition flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 class="w-3 h-3 text-red-400" />
                  <span>{{ localeStore.t('Gỡ', 'Remove') }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Khi Chưa Có Ảnh: Vùng Drag & Drop Hoặc Click Upload -->
          <div
            v-else
            @click="triggerFileInput"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
            class="border-2 border-dashed rounded-lg p-5 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-1.5 group"
            :class="isDragging ? 'border-amber-400 bg-amber-400/10' : 'border-[#262c3b] bg-[#0c0e14] hover:border-amber-400/60 hover:bg-[#121620]'"
          >
            <div class="w-8 h-8 rounded-full bg-[#181d28] border border-[#2b3345] flex items-center justify-center text-zinc-400 group-hover:text-amber-400 transition">
              <UploadCloud class="w-4 h-4" />
            </div>
            <span class="text-xs font-bold text-zinc-200 group-hover:text-amber-400 transition block">
              {{ localeStore.t('Bấm để chọn file ảnh hoặc kéo thả vào đây', 'Click to select image or drag & drop here') }}
            </span>
            <span class="text-[10px] text-zinc-500 font-mono block">
              {{ localeStore.t('Hỗ trợ PNG, JPG, WEBP (Tối đa 10MB)', 'Supports PNG, JPG, WEBP (Max 10MB)') }}
            </span>
          </div>
        </div>

        <!-- Chú Thích Ảnh (Caption) -->
        <div>
          <label class="block text-xs font-mono uppercase text-zinc-400 mb-1">
            {{ localeStore.t('Chú Thích Ảnh (Caption / Alt Text)', 'Image Caption / Alt Text') }}
          </label>
          <input
            v-model="imageCaption"
            type="text"
            :placeholder="localeStore.t('Ví dụ: Thực thể The Watcher xuất hiện trên xà nhà sảnh Bắc', 'Example: The Watcher entity spotted in North Hall')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-[#222732]">
          <button
            type="button"
            @click="isImageModalOpen = false"
            class="px-3 py-1.5 rounded text-xs font-mono text-zinc-400 hover:text-white transition"
          >
            {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
          </button>
          <button
            type="button"
            @click="handleInsertImage"
            class="px-4 py-1.5 rounded bg-amber-400 text-black font-semibold text-xs flex items-center gap-1.5 hover:bg-amber-300 transition shadow-md shadow-amber-400/20"
          >
            <Plus class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('Chèn Vào Văn Bản', 'Insert Into Text') }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

