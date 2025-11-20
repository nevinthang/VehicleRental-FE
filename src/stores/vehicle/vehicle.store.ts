import type {
  Vehicle,
  CreateVehicleRequest,
  UpdateVehicleRequest,
} from '@/interfaces/vehicle.interface'
import { defineStore } from 'pinia'
import axios from 'axios'
import { toast } from 'vue-sonner'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'
import { getAuthToken, handleAuthError } from '@/lib/auth'
import { useRouter } from 'vue-router'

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
    async fetchAllVehicles() {
      if (this.isLoadingList) return
      this.isLoadingList = true
      this.error = null
      const router = useRouter()
      const token = getAuthToken()

      const apiCall = async (): Promise<Vehicle[]> => {
        const response = await axios.get<CommonResponseInterface<Vehicle[]>>(baseVehicleUrl)

        if (response.data && response.data.status === 200 && response.data.data) {
          this.vehicles = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Gagal mengambil data vehicles.')
        }
      }

      // 2. Jalankan dengan toast.promise
      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil data vehicles...',
          success: 'Data vehicles berhasil dimuat.',
          error: (err) => err.message, 
        })
      } catch (error: any) {
          if (axios.isAxiosError(error) && error.response) {
            await handleAuthError(error.response.status, router)
          }
          this.error = error instanceof Error ? error.message : 'Unknown error'
          toast.error(`Error saat memuat vehicles: ${this.error}`)
      } finally {
        this.isLoadingList = false
      }
    },

    async fetchVehicleById(id: string) {
      const cachedVehicle = this.getVehicleById(id)
      if (cachedVehicle) {
        this.currentVehicle = cachedVehicle
        return 
      }

      this.isLoadingDetail = true
      this.currentVehicle = null
      this.error = null
      const router = useRouter()
      const token = getAuthToken()

      const apiCall = async (): Promise<Vehicle> => {
        const response = await axios.get<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          this.currentVehicle = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Vehicle tidak ditemukan.')
        }
      }

      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil detail vehicle...',
          success: 'Detail vehicle berhasil dimuat.',
          error: (err) => err.message,
        })
      } catch (error: any) {
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat memuat vehicle: ${this.error}`)
      } finally {
        this.isLoadingDetail = false
      }
    },

    async createVehicle(payload: CreateVehicleRequest): Promise<Vehicle | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Menyimpan vehicle baru...')
      const router = useRouter()
      const token = getAuthToken()

      try {
        const response = await axios.post<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/create`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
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
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat membuat vehicle: ${this.error}`)
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    async updateVehicle(id: string, payload: UpdateVehicleRequest): Promise<Vehicle | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Memperbarui vehicle...')
      const router = useRouter()
      const token = getAuthToken()

      try {
        const response = await axios.put<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/update/${id}`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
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
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat memperbarui vehicle: ${this.error}`)
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    async deleteVehicle(id: string): Promise<boolean> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Menghapus vehicle...')
      const router = useRouter()
      const token = getAuthToken()

      try {
        const response = await axios.delete<CommonResponseInterface<Vehicle>>(
          `${baseVehicleUrl}/delete/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        if (response.data && response.data.status === 200) {
          this.vehicles = this.vehicles.filter((v) => v.id !== id)

          toast.dismiss(loadingToastId)
          toast.success('Vehicle berhasil dihapus.')
          return true
        } else {
          throw new Error(response.data?.message || 'Gagal menghapus vehicle.')
        }
      } catch (error: any) {
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat menghapus vehicle: ${this.error}`)
        return false
      } finally {
        this.isLoadingDetail = false
      }
    },

    clearCurrentVehicle() {
      this.currentVehicle = null
      this.error = null
    },
  },
})
