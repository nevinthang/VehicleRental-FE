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
import type { CommonResponseInterface } from '@/interfaces/common.response.interface' // Sesuaikan path

// URL Base dari Controller Anda
const baseBookingUrl = import.meta.env.VITE_API_URL + '/bookings'

// Tentukan bentuk (shape) dari state Pinia Anda
export interface RentalBookingState {
  bookings: RentalBooking[] // Untuk menampung daftar semua booking
  currentBooking: RentalBooking | null // Untuk menampung satu booking (saat di-detail atau edit)
  isLoadingList: boolean // Status loading untuk daftar/tabel
  isLoadingDetail: boolean // Status loading untuk form/detail
  error: string | null // Untuk menyimpan pesan error
}

// Definisikan store
export const useRentalBookingStore = defineStore('rentalBooking', {
  /**
   * =======================================================
   * STATE
   * =======================================================
   */
  state: (): RentalBookingState => ({
    bookings: [],
    currentBooking: null,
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
    /**
     * Mengambil satu booking dari state 'bookings' berdasarkan ID.
     */
    getBookingById: (state) => (id: string) => {
      return state.bookings.find((b) => b.id === id)
    },
  },

  /**
   * =======================================================
   * ACTIONS
   * =======================================================
   */
  actions: {
    /**
     * (READ) Mengambil semua data booking
     */
    async fetchAllBookings() {
      if (this.isLoadingList) return
      this.isLoadingList = true
      this.error = null

      const apiCall = async (): Promise<RentalBooking[]> => {
        // GET /api/rental-booking/
        const response = await axios.get<CommonResponseInterface<RentalBooking[]>>(
          `${baseBookingUrl}/`,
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
        this.error = error.message
      } finally {
        this.isLoadingList = false
      }
    },

    /**
     * (READ) Mengambil satu data booking berdasarkan ID
     */
    async fetchBookingById(id: string, forceRefresh: boolean = false) {
      const cachedBooking = this.getBookingById(id)
      if (cachedBooking && !forceRefresh) {
        this.currentBooking = cachedBooking
        return // Data sudah ada
      }

      this.isLoadingDetail = true
      this.currentBooking = null
      this.error = null

      const apiCall = async (): Promise<RentalBooking> => {
        // GET /api/rental-booking/{id}
        const response = await axios.get<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}`,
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

    /**
     * (CREATE) Membuat booking baru
     */
    async createBooking(payload: CreateRentalBookingRequest): Promise<RentalBooking | null> {
      this.isLoadingDetail = true

      // Pastikan listOfAddOnIds selalu array
      const safePayload: CreateRentalBookingRequest = {
        ...payload,
        listOfAddOnIds: Array.isArray(payload.listOfAddOnIds) ? payload.listOfAddOnIds : [],
      }

      // Backend expects withDriver, addOnIds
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

      console.log('[RentalBookingStore] createBooking payload', safePayload)

      try {
        toast.loading('Menyimpan booking baru...')

        // POST /api/rental-booking/
        const response = await axios.post<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/`,
          backendPayload,
        )

        console.log('[RentalBookingStore] createBooking response', response.data)

        if (response.data && response.data.status === 201 && response.data.data) {
          const newBooking = response.data.data
          this.bookings.push(newBooking) // Mutate state

          toast.dismiss()
          toast.success('Booking berhasil dibuat.')
          return newBooking
        } else {
          throw new Error(response.data?.message || 'Gagal membuat booking.')
        }
      } catch (error: any) {
        toast.dismiss()
        console.error('❌ createBooking error:', error)
        toast.error(error?.response?.data?.message || error?.message || 'Gagal membuat booking.')
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * (UPDATE) Memperbarui detail booking (waktu, lokasi, dll.)
     */
    async updateBookingDetails(
      id: string,
      payload: UpdateRentalBookingDetailsRequest,
    ): Promise<RentalBooking | null> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<RentalBooking> => {
        // PUT /api/rental-booking/{id}/update-details
        // Map FE -> BE keys (withDriver)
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
        const response = await axios.put<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}/update-details`,
          backendPayload,
        )
        if (response.data && response.data.status === 200 && response.data.data) {
          return response.data.data // Data booking yang sudah ter-update
        } else {
          throw new Error(response.data?.message || 'Gagal update detail booking.')
        }
      }

      try {
        const promise = apiCall()
        toast.promise(promise, {
          loading: 'Memperbarui detail booking...',
          success: 'Detail booking berhasil diperbarui.',
          error: (err: any) => err?.message || 'Gagal update detail booking.',
        })
        const updatedBooking = await promise
        // Mutate state setelah sukses
        const index = this.bookings.findIndex((b) => b.id === id)
        if (index !== -1) this.bookings[index] = updatedBooking
        if (this.currentBooking?.id === id) this.currentBooking = updatedBooking

        return updatedBooking
      } catch (error: any) {
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * (UPDATE) Memperbarui status booking (UPCOMING, ONGOING, DONE)
     */
    async updateBookingStatus(
      id: string,
      payload: UpdateRentalBookingStatusRequest,
    ): Promise<RentalBooking | null> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<RentalBooking> => {
        // PUT /api/rental-booking/{id}/update-status
        const response = await axios.put<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}/update-status`,
          payload,
        )
        if (response.data && response.data.status === 200 && response.data.data) {
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Gagal update status booking.')
        }
      }

      try {
        const promise = apiCall()
        toast.promise(promise, {
          loading: 'Memperbarui status booking...',
          success: 'Status booking berhasil diperbarui.',
          error: (err: any) => err?.message || 'Gagal update status booking.',
        })
        const updatedBooking = await promise
        // Mutate state
        const index = this.bookings.findIndex((b) => b.id === id)
        if (index !== -1) this.bookings[index] = updatedBooking
        if (this.currentBooking?.id === id) this.currentBooking = updatedBooking

        return updatedBooking
      } catch (error: any) {
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * (UPDATE) Memperbarui add-on booking
     */
    async updateBookingAddOns(
      id: string,
      payload: UpdateRentalBookingAddOnRequest,
    ): Promise<RentalBooking | null> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<RentalBooking> => {
        // PUT /api/rental-booking/{id}/update-addons
        const backendPayload = {
          addOnIds: Array.isArray(payload.listOfAddOnIds) ? payload.listOfAddOnIds : [],
        }
        const response = await axios.put<CommonResponseInterface<RentalBooking>>(
          `${baseBookingUrl}/${id}/update-addons`,
          backendPayload,
        )
        if (response.data && response.data.status === 200 && response.data.data) {
          return response.data.data
        } else {
          throw new Error(response.data?.message || 'Gagal update add-on booking.')
        }
      }

      try {
        const promise = apiCall()
        toast.promise(promise, {
          loading: 'Memperbarui add-on booking...',
          success: 'Add-on booking berhasil diperbarui.',
          error: (err: any) => err?.message || 'Gagal update add-on booking.',
        })
        const updatedBooking = await promise
        // Mutate state
        const index = this.bookings.findIndex((b) => b.id === id)
        if (index !== -1) this.bookings[index] = updatedBooking
        if (this.currentBooking?.id === id) this.currentBooking = updatedBooking

        return updatedBooking
      } catch (error: any) {
        this.error = error.message
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * (DELETE) Membatalkan/menghapus booking (soft delete)
     */
    async deleteBooking(id: string): Promise<boolean> {
      this.isLoadingDetail = true

      const apiCall = async (): Promise<boolean> => {
        // DELETE /api/rental-booking/{id}
        const response = await axios.delete<CommonResponseInterface<any>>(`${baseBookingUrl}/${id}`)
        if (response.data && response.data.status === 200) {
          this.bookings = this.bookings.filter((b) => b.id !== id) // Mutate state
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
        return true // Sukses
      } catch (error: any) {
        this.error = error.message
        return false // Gagal
      } finally {
        this.isLoadingDetail = false
      }
    },

    /**
     * Membersihkan state currentBooking
     */
    clearCurrentBooking() {
      this.currentBooking = null
      this.error = null
    },
  },
})
