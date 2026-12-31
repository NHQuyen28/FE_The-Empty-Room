<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-vue-next'
import { useToastStore, type ToastVariant } from '../../stores/toast'

const route = useRoute()
const toastStore = useToastStore()

const isAdmin = computed(() => route.path.startsWith('/admin'))

const getVariantMeta = (variant: ToastVariant) => {
  switch (variant) {
    case 'success':
      return {
        icon: CheckCircle2,
        accent: 'bg-emerald-400',
        iconClass: 'text-emerald-400',
        borderClass: isAdmin.value ? 'border-emerald-600/50' : 'border-emerald-500/70'
      }
    case 'error':
      return {
        icon: AlertCircle,
        accent: 'bg-red-500',
        iconClass: 'text-red-400',
        borderClass: isAdmin.value ? 'border-red-600/55' : 'border-backrooms-rec/80'
      }
    case 'warning':
      return {
        icon: AlertTriangle,
        accent: 'bg-amber-400',
        iconClass: 'text-amber-400',
        borderClass: isAdmin.value ? 'border-amber-500/55' : 'border-backrooms-yellow/80'
      }
    default:
      return {
        icon: Info,
        accent: 'bg-sky-400',
        iconClass: 'text-sky-400',
        borderClass: isAdmin.value ? 'border-slate-600/70' : 'border-backrooms-border'
      }
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="toastStore.items.length > 0"
      class="fixed top-16 right-4 sm:right-5 z-[95] flex flex-col gap-2.5 w-[min(380px,calc(100vw-2rem))] pointer-events-none"
      role="region"
      aria-live="polite"
      aria-label="Notifications"
    >
      <TransitionGroup
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-x-4 scale-95"
        enter-to-class="opacity-100 translate-x-0 scale-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 translate-x-0 scale-100"
        leave-to-class="opacity-0 translate-x-4 scale-95"
        move-class="transition-transform duration-200 ease-out"
      >
        <div
          v-for="item in toastStore.items"
          :key="item.id"
          class="pointer-events-auto relative overflow-hidden border shadow-2xl"
          :class="[
            isAdmin
              ? 'tactical-glass-admin rounded-lg text-slate-100 font-sans'
              : 'tactical-glass text-slate-100 font-terminal',
            getVariantMeta(item.variant).borderClass
          ]"
        >
          <div class="px-3.5 py-3 flex items-start gap-2.5 text-xs">
            <component
              :is="getVariantMeta(item.variant).icon"
              class="w-4 h-4 shrink-0 mt-0.5"
              :class="getVariantMeta(item.variant).iconClass"
            />
            <div class="flex-1 min-w-0 space-y-0.5">
              <div
                v-if="item.title"
                class="font-bold uppercase tracking-wider text-[11px] text-white"
              >
                {{ item.title }}
              </div>
              <p class="leading-relaxed text-slate-200 break-words">
                {{ item.message }}
              </p>
            </div>
            <button
              type="button"
              @click="toastStore.dismiss(item.id)"
              class="p-0.5 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
              aria-label="Close notification"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>

          <!-- Hairline auto-dismiss countdown bar -->
          <div class="h-[2px] w-full bg-white/5 overflow-hidden">
            <div
              class="h-full w-full kobra-toast-progress"
              :class="getVariantMeta(item.variant).accent"
              :style="{ animationDuration: `${item.durationMs}ms` }"
            ></div>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

