import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type Locale = 'vi' | 'en'

const STORAGE_KEY = 'ter_locale'

export const useLocaleStore = defineStore('locale', () => {
  const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
  const locale = ref<Locale>(saved === 'en' ? 'en' : 'vi')

  const isVi = computed(() => locale.value === 'vi')
  const isEn = computed(() => locale.value === 'en')

  const setLocale = (next: Locale) => {
    locale.value = next
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, next)
    }
  }

  const toggleLocale = () => {
    setLocale(locale.value === 'vi' ? 'en' : 'vi')
  }

  const t = (viText: string, enText: string) => {
    return locale.value === 'vi' ? viText : enText
  }

  return {
    locale,
    isVi,
    isEn,
    setLocale,
    toggleLocale,
    t
  }
})
