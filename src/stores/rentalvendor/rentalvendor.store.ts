import type {
  RentalVendor,
  RentalVendorRequest,
} from '@/interfaces/rentalvendor/rentalvendor.interface'
import { defineStore } from 'pinia'
import axios from 'axios'
import { toast } from 'vue-sonner'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'

// Sesuaikan endpoint API Anda
const baseVendorUrl = import.meta.env.VITE_API_URL + '/rental-vendor'

// 1. Definisikan State
export interface RentalVendorState {
  vendors: RentalVendor[]
  currentVendor: RentalVendor | null
  isLoadingList: boolean // Loading untuk tabel
  isLoadingDetail: boolean // Loading untuk form/detail
  error: string | null
}

export const useRentalVendorStore = defineStore('rentalVendor', {
  /**
   * =======================================================
   * STATE
   * =======================================================
   */
  state: (): RentalVendorState => ({
    vendors: [],
    currentVendor: null,
    isLoadingList: false,
    isLoadingDetail: false,
    error: null,
  }),

  /**
   * =======================================================
   * GETTERS
   * =======================================================
   */
  getters: {
    getVendorById: (state) => (id: number) => {
      // Ingat ID vendor adalah number
      return state.vendors.find((v) => v.id === id)
    },
  },

  /**
   * =======================================================
   * ACTIONS
   * =======================================================
   */
  actions: {
    /**
     * (READ) Mengambil semua data vendor
     */
    async fetchAllVendors() {
      if (this.isLoadingList) return
      // Jangan fetch ulang jika data sudah ada
      if (this.vendors.length > 0) return

      this.isLoadingList = true
      this.error = null

      const apiCall = async (): Promise<RentalVendor[]> => {
        const response = await axios.get<CommonResponseInterface<RentalVendor[]>>(baseVendorUrl)

        if (response.data && response.data.status === 200 && response.data.data) {
          this.vendors = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Gagal mengambil data vendor.')
        }
      }

      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil data vendor...',
          success: 'Data vendor berhasil dimuat.',
          error: (err) => err.message,
        })
      } catch (error: any) {
        this.error = error.message
      } finally {
        this.isLoadingList = false
      }
    },

    /**
     * (READ) Mengambil satu data vendor berdasarkan ID
     */
    async fetchVendorById(id: number) {
      // Cek cache
      const cachedVendor = this.getVendorById(id)
      if (cachedVendor) {
        this.currentVendor = cachedVendor
        return
      }

      this.isLoadingDetail = true
      this.currentVendor = null
      this.error = null

      const apiCall = async (): Promise<RentalVendor> => {
        const response = await axios.get<CommonResponseInterface<RentalVendor>>(
          `${baseVendorUrl}/${id}`,
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          this.currentVendor = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Vendor tidak ditemukan.')
        }
      }

      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil detail vendor...',
          success: 'Detail vendor berhasil dimuat.',
          error: (err) => err.message,
        })
      } catch (error: any) {
        this.error = error.message
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * (CREATE) Membuat vendor baru
     */
    async createVendor(payload: RentalVendorRequest): Promise<RentalVendor | null> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<RentalVendor> => {
        const response = await axios.post<CommonResponseInterface<RentalVendor>>(
          baseVendorUrl,
          payload,
        )

        if (response.data && response.data.status === 201 && response.data.data) {
          const newVendor = response.data.data
          this.vendors.push(newVendor) // Mutate state
          return newVendor
        } else {
          throw new Error(response.data?.message || 'Gagal membuat vendor.')
        }
      }

      try {
        const newVendor = await toast.promise(apiCall(), {
          loading: 'Menyimpan vendor baru...',
          success: 'Vendor berhasil dibuat.',
          error: (err) => err.message,
        })
        return newVendor // Kembalikan ke komponen
      } catch (error: any) {
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * (UPDATE) Memperbarui vendor
     */
    async updateVendor(id: number, payload: RentalVendorRequest): Promise<RentalVendor | null> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<RentalVendor> => {
        const response = await axios.put<CommonResponseInterface<RentalVendor>>(
          `${baseVendorUrl}/${id}`,
          payload,
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          const updatedVendor = response.data.data
          // Update state
          const index = this.vendors.findIndex((v) => v.id === id)
          if (index !== -1) this.vendors[index] = updatedVendor
          if (this.currentVendor?.id === id) this.currentVendor = updatedVendor

          return updatedVendor
        } else {
          throw new Error(response.data?.message || 'Gagal update vendor.')
        }
      }

      try {
        const updatedVendor = await toast.promise(apiCall(), {
          loading: 'Memperbarui vendor...',
          success: 'Vendor berhasil diperbarui.',
          error: (err) => err.message,
        })
        return updatedVendor // Kembalikan ke komponen
      } catch (error: any) {
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * (DELETE) Menghapus vendor
     */
    async deleteVendor(id: number): Promise<boolean> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<boolean> => {
        const response = await axios.delete<CommonResponseInterface<any>>(`${baseVendorUrl}/${id}`)

        if (response.data && response.data.status === 200) {
          this.vendors = this.vendors.filter((v) => v.id !== id) // Mutate state
          return true
        } else {
          throw new Error(response.data?.message || 'Gagal menghapus vendor.')
        }
      }

      try {
        await toast.promise(apiCall(), {
          loading: 'Menghapus vendor...',
          success: 'Vendor berhasil dihapus.',
          error: (err) => err.message,
        })
        return true // Sukses
      } catch (error: any) {
        this.error = error.message
        return false // Gagal
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * Membersihkan state currentVendor
     */
    clearCurrentVendor() {
      this.currentVendor = null
      this.error = null
    },
  },
})
