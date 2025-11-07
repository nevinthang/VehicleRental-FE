import type {
  Vehicle,
  CreateVehicleRequest,
  UpdateVehicleRequest,
} from '@/interfaces/vehicle.interface'
import { defineStore } from 'pinia'
import axios from 'axios'
import { toast } from 'vue-sonner'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'

const baseVehicleUrl = import.meta.env.VITE_API_URL + '/vehicle'

export interface VehicleState {
  vehicles: Vehicle[]
  currentVehicle: Vehicle | null
  isLoadingList: boolean
  isLoadingDetail: boolean
  error: string | null
}

export const useVehicleStore = defineStore('vehicle', {
  state: (): VehicleState => ({
    vehicles: [],
    currentVehicle: null,
    isLoadingList: false,
    isLoadingDetail: false,
    error: null,
  }),

  getters: {
    getVehicleById: (state) => (id: string) => {
      return state.vehicles.find((v) => v.id === id)
    },
  },

  actions: {
    /**
     * =======================================================
     * (READ) Mengambil semua data vehicle
     * =======================================================
     */
    async fetchAllVehicles() {
      if (this.isLoadingList) return
      this.isLoadingList = true
      this.error = null

      // 1. Definisikan fungsi promise
      const apiCall = async (): Promise<Vehicle[]> => {
        const response = await axios.get<CommonResponseInterface<Vehicle[]>>(baseVehicleUrl)

        if (response.data && response.data.status === 200 && response.data.data) {
          this.vehicles = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Gagal mengambil data vehicles.')
        }
        // Error axios (4xx/5xx) akan otomatis di-throw
      }

      // 2. Jalankan dengan toast.promise
      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil data vehicles...',
          success: 'Data vehicles berhasil dimuat.',
          error: (err) => err.message, // Menampilkan pesan error dari API
        })
      } catch (error: any) {
        this.error = error.message
      } finally {
        this.isLoadingList = false
      }
    },

    /**
     * =======================================================
     * (READ) Mengambil satu data vehicle berdasarkan ID
     * =======================================================
     */
    async fetchVehicleById(id: string) {
      const cachedVehicle = this.getVehicleById(id)
      if (cachedVehicle) {
        this.currentVehicle = cachedVehicle
        return // Data sudah ada
      }

      this.isLoadingDetail = true
      this.currentVehicle = null
      this.error = null

      // 1. Definisikan fungsi promise
      const apiCall = async (): Promise<Vehicle> => {
        const response = await axios.get<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/${id}`,
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          this.currentVehicle = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Vehicle tidak ditemukan.')
        }
      }

      // 2. Jalankan dengan toast.promise
      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil detail vehicle...',
          success: 'Detail vehicle berhasil dimuat.',
          error: (err) => err.message,
        })
      } catch (error: any) {
        this.error = error.message
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * =======================================================
     * (CREATE) Membuat vehicle baru
     * =======================================================
     */
    async createVehicle(payload: CreateVehicleRequest): Promise<Vehicle | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Menyimpan vehicle baru...')

      try {
        const response = await axios.post<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/create`,
          payload,
        )

        if (response.data && response.data.status === 201 && response.data.data) {
          const newVehicle = response.data.data
          this.vehicles.push(newVehicle) // Mutate state

          toast.dismiss(loadingToastId)
          toast.success('Vehicle berhasil dibuat.')
          return newVehicle
        } else {
          throw new Error(response.data?.message || 'Gagal membuat vehicle.')
        }
      } catch (error: any) {
        // Dismiss only the loading toast, keep error toast from axios interceptor
        toast.dismiss(loadingToastId)
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * =======================================================
     * (UPDATE) Memperbarui vehicle
     * =======================================================
     */
    async updateVehicle(id: string, payload: UpdateVehicleRequest): Promise<Vehicle | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Memperbarui vehicle...')

      try {
        const response = await axios.put<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/update/${id}`,
          payload,
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          const updatedVehicle = response.data.data
          // Update state
          const index = this.vehicles.findIndex((v) => v.id === id)
          if (index !== -1) this.vehicles[index] = updatedVehicle
          if (this.currentVehicle?.id === id) this.currentVehicle = updatedVehicle

          toast.dismiss(loadingToastId)
          toast.success('Vehicle berhasil diperbarui.')
          return updatedVehicle
        } else {
          throw new Error(response.data?.message || 'Gagal update vehicle.')
        }
      } catch (error: any) {
        // Dismiss only the loading toast, keep error toast from axios interceptor
        toast.dismiss(loadingToastId)
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * =======================================================
     * (DELETE) Menghapus vehicle
     * =======================================================
     */
    async deleteVehicle(id: string): Promise<boolean> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Menghapus vehicle...')

      try {
        const response = await axios.delete<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/delete/${id}`,
        )

        if (response.data && response.data.status === 200) {
          this.vehicles = this.vehicles.filter((v) => v.id !== id) // Mutate state

          toast.dismiss(loadingToastId)
          toast.success('Vehicle berhasil dihapus.')
          return true
        } else {
          throw new Error(response.data?.message || 'Gagal menghapus vehicle.')
        }
      } catch (error: any) {
        // Dismiss only the loading toast, keep error toast from axios interceptor
        toast.dismiss(loadingToastId)
        this.error = error.message
        return false
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * Membersihkan state currentVehicle
     */
    clearCurrentVehicle() {
      this.currentVehicle = null
      this.error = null
    },
  },
})
