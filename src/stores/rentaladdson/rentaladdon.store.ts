import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'
import { toast } from 'vue-sonner'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'
import type { RentalAddOn } from '@/interfaces/rentaladdon.interface' // Asumsi path ini

const baseAddOnUrl = import.meta.env.VITE_API_URL + '/rental-addons'

export const useRentalAddOnStore = defineStore('rentalAddOn', {
  state: () => ({
    addOns: [] as RentalAddOn[],
    isLoadingList: false,
  }),
  actions: {
    async fetchAllAddOns() {
      if (this.addOns.length > 0 || this.isLoadingList) return
      this.isLoadingList = true

      const apiCall = async (): Promise<RentalAddOn[]> => {
        const response = await axios.get<CommonResponseInterface<RentalAddOn[]>>(baseAddOnUrl)
        if (response.data && response.data.status === 200 && response.data.data) {
          this.addOns = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Gagal mengambil data add-ons.')
        }
      }
      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil data add-ons...',
          success: 'Data add-ons berhasil dimuat.',
          error: (err: any) => err?.message || 'Gagal mengambil data add-ons.',
        })
      } catch (error) {
        // toast handle
      } finally {
        this.isLoadingList = false
      }
    },
  },
})
