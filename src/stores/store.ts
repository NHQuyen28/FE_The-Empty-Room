import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  StoreItem,
  CreatePayOSLinkRequest,
  VerifySkinForCheckoutRequest
} from '../types/store'
import { storeService } from '../services/storeService'
import { sampleStoreItems } from '../data/samples'
import { isLocalhost } from '../utils/env'

const getLocalSkinsFallback = (rarity?: string): StoreItem[] => {
  if (!rarity || rarity === 'all') return [...sampleStoreItems]
  return sampleStoreItems.filter(s => s.rarity === rarity)
}

export const useStoreStore = defineStore('store', () => {
  const skins = ref<StoreItem[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const fetchSkins = async () => {
    isLoading.value = true
    error.value = null
    try {
      const res = await storeService.getSkins()
      const data = res.data || []
      skins.value = data.length === 0 && isLocalhost() ? getLocalSkinsFallback() : data
      return skins.value
    } catch (err: any) {
      if (isLocalhost()) {
        skins.value = getLocalSkinsFallback()
        return skins.value
      }
      error.value = err?.message || 'Không thể tải danh sách skin từ máy chủ'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const fetchMyPayments = async (page: number = 1, limit: number = 10) => {
    const res = await storeService.getMyPayments(page, limit)
    return res.data
  }

  const getSkinByKey = async (itemKey: string) => {
    const res = await storeService.getSkinByKey(itemKey)
    return res.data
  }

  const verifySkinForCheckout = async (itemKey: string, payload: VerifySkinForCheckoutRequest) => {
    const res = await storeService.verifySkinForCheckout(itemKey, payload)
    return res.data
  }

  const createPayOSLink = async (payload: CreatePayOSLinkRequest) => {
    const res = await storeService.createPayOSLink(payload)
    return res.data
  }

  const checkOrderStatus = async (orderCode: number | string) => {
    const res = await storeService.getOrderStatus(orderCode)
    return res.data
  }

  return {
    skins,
    isLoading,
    error,
    fetchSkins,
    fetchMyPayments,
    getSkinByKey,
    verifySkinForCheckout,
    createPayOSLink,
    checkOrderStatus
  }
})
