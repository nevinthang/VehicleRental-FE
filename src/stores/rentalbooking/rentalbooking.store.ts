import type {
  RentalBooking,
  CreateRentalBookingRequest,
  UpdateRentalBookingDetailsRequest,
  UpdateRentalBookingStatusRequest,
  UpdateRentalBookingAddOnRequest,
} from '@/interfaces/rentalbooking.interface'
import { defineStore } from 'pinia'
import axios from 'axios'
import { toast } from 'vue-sonner'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface' 
import { getAuthToken, handleAuthError } from '@/lib/auth'
import { useRouter } from 'vue-router'

const baseBookingUrl = import.meta.env.VITE_API_URL + '/bookings'

export interface RentalBookingState {
  bookings: RentalBooking[] 
  currentBooking: RentalBooking | null
  isLoadingList: boolean 
  isLoadingDetail: boolean 
  error: string | null 
}

export const useRentalBookingStore = defineStore('rentalBooking', {

  state: (): RentalBookingState => ({
    bookings: [],
    currentBooking: null,
    isLoadingList: false,
    isLoadingDetail: false,
    error: null,
  }),

  getters: {
    getBookingById: (state) => (id: string) => {
      return state.bookings.find((b) => b.id === id)
    },
  },

  actions: {
    async fetchAllBookings() {
      if (this.isLoadingList) return
      this.isLoadingList = true
      this.error = null
      const router = useRouter()
      const token = getAuthToken()


      const apiCall = async (): Promise<RentalBooking[]> => {
        const response = await axios.get<CommonResponseInterface<RentalBooking[]>>(
          `${baseBookingUrl}/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
        if (response.data && response.data.status === 200 && response.data.data) {
          this.bookings = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Gagal mengambil data bookings.')
        }
      }

      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil data bookings...',
          success: 'Data bookings berhasil dimuat.',
          error: (err: any) => err?.message || 'Gagal mengambil data bookings.',
        })
      } catch (error: any) {
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat memuat booking: ${this.error}`)
      } finally {
        this.isLoadingList = false
      }
    },

    async fetchBookingById(id: string, forceRefresh: boolean = false) {
      const cachedBooking = this.getBookingById(id)
      if (cachedBooking && !forceRefresh) {
        this.currentBooking = cachedBooking
        return 
      }

      this.isLoadingDetail = true
      this.currentBooking = null
      this.error = null
      const token = getAuthToken()
      const router = useRouter()

      const apiCall = async (): Promise<RentalBooking> => {
        const response = await axios.get<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )
        if (response.data && response.data.status === 200 && response.data.data) {
          this.currentBooking = response.data.data
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Booking tidak ditemukan.')
        }
      }

      try {
        await toast.promise(apiCall(), {
          loading: 'Mengambil detail booking...',
          success: 'Detail booking berhasil dimuat.',
          error: (err: any) => err?.message || 'Gagal mengambil detail booking.',
        })
      } catch (error: any) {
        this.error = error.message
      } finally {
        this.isLoadingDetail = false
      }
    },

    async createBooking(payload: CreateRentalBookingRequest): Promise<RentalBooking | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Menyimpan booking baru...')

      const safePayload: CreateRentalBookingRequest = {
        ...payload,
        listOfAddOnIds: Array.isArray(payload.listOfAddOnIds) ? payload.listOfAddOnIds : [],
      }

      const backendPayload = {
        vehicleId: safePayload.vehicleId,
        pickUpTime: safePayload.pickUpTime,
        dropOffTime: safePayload.dropOffTime,
        pickUpLocation: safePayload.pickUpLocation,
        dropOffLocation: safePayload.dropOffLocation,
        capacityNeeded: safePayload.capacityNeeded,
        transmissionNeeded: safePayload.transmissionNeeded,
        withDriver: safePayload.includeDriver,
        addOnIds: safePayload.listOfAddOnIds,
      }

      console.log('[RentalBookingStore] createBooking payload', backendPayload)

      try {
        const response = await axios.post<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/`,
          backendPayload,
        )

        console.log('[RentalBookingStore] createBooking response', response.data)

        if (response.data && response.data.status === 201 && response.data.data) {
          const newBooking = response.data.data
          this.bookings.push(newBooking) 

          toast.dismiss(loadingToastId)
          toast.success('Booking berhasil dibuat.')
          return newBooking
        } else {
          throw new Error(response.data?.message || 'Gagal membuat booking.')
        }
      } catch (error: any) {
        toast.dismiss(loadingToastId)
        console.error('❌ createBooking error:', error)
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    async updateBookingDetails(
      id: string,
      payload: UpdateRentalBookingDetailsRequest,
    ): Promise<RentalBooking | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Memperbarui detail booking...')

      try {
        const backendPayload = {
          vehicleId: payload.vehicleId,
          pickUpTime: payload.pickUpTime,
          dropOffTime: payload.dropOffTime,
          pickUpLocation: payload.pickUpLocation,
          dropOffLocation: payload.dropOffLocation,
          capacityNeeded: payload.capacityNeeded,
          transmissionNeeded: payload.transmissionNeeded,
          withDriver: payload.includeDriver,
        }
        console.log('[RentalBookingStore] updateBookingDetails payload', backendPayload)

        const response = await axios.put<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}/update-details`,
          backendPayload,
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          const updatedBooking = response.data.data
          // Mutate state setelah sukses
          const index = this.bookings.findIndex((b) => b.id === id)
          if (index !== -1) this.bookings[index] = updatedBooking
          if (this.currentBooking?.id === id) this.currentBooking = updatedBooking

          toast.dismiss(loadingToastId)
          toast.success('Detail booking berhasil diperbarui.')
          return updatedBooking
        } else {
          throw new Error(response.data?.message || 'Gagal update detail booking.')
        }
      } catch (error: any) {
        toast.dismiss(loadingToastId)
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    async updateBookingStatus(
      id: string,
      payload: UpdateRentalBookingStatusRequest,
    ): Promise<RentalBooking | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Memperbarui status booking...')

      try {
        const response = await axios.put<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}/update-status`,
          payload,
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          const updatedBooking = response.data.data
          // Mutate state
          const index = this.bookings.findIndex((b) => b.id === id)
          if (index !== -1) this.bookings[index] = updatedBooking
          if (this.currentBooking?.id === id) this.currentBooking = updatedBooking

          toast.dismiss(loadingToastId)
          toast.success('Status booking berhasil diperbarui.')
          return updatedBooking
        } else {
          throw new Error(response.data?.message || 'Gagal update status booking.')
        }
      } catch (error: any) {
        toast.dismiss(loadingToastId)
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    async updateBookingAddOns(
      id: string,
      payload: UpdateRentalBookingAddOnRequest,
    ): Promise<RentalBooking | null> {
      this.isLoadingDetail = true
      const loadingToastId = toast.loading('Memperbarui add-on booking...')

      try {
        const backendPayload = {
          addOnIds: Array.isArray(payload.listOfAddOnIds) ? payload.listOfAddOnIds : [],
        }
        console.log('[RentalBookingStore] updateBookingAddOns payload', backendPayload)

        const response = await axios.put<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}/update-addons`,
          backendPayload,
        )

        if (response.data && response.data.status === 200 && response.data.data) {
          const updatedBooking = response.data.data
          // Mutate state
          const index = this.bookings.findIndex((b) => b.id === id)
          if (index !== -1) this.bookings[index] = updatedBooking
          if (this.currentBooking?.id === id) this.currentBooking = updatedBooking

          toast.dismiss(loadingToastId)
          toast.success('Add-on booking berhasil diperbarui.')
          return updatedBooking
        } else {
          throw new Error(response.data?.message || 'Gagal update add-on booking.')
        }
      } catch (error: any) {
        toast.dismiss(loadingToastId)
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    async deleteBooking(id: string): Promise<boolean> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<boolean> => {
        const response = await axios.delete<CommonResponseInterface<any>>(`${baseBookingUrl}/${id}`)
        if (response.data && response.data.status === 200) {
          this.bookings = this.bookings.filter((b) => b.id !== id) 
          return true
        } else {
          throw new Error(response.data?.message || 'Gagal membatalkan booking.')
        }
      }

      try {
        await toast.promise(apiCall(), {
          loading: 'Membatalkan booking...',
          success: 'Booking berhasil dibatalkan.',
          error: (err: any) => err?.message || 'Gagal membatalkan booking.',
        })
        return true 
      } catch (error: any) {
        this.error = error.message
        return false 
      } finally {
        this.isLoadingDetail = false
      }
    },

    clearCurrentBooking() {
      this.currentBooking = null
      this.error = null
    },
  },
})
