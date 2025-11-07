import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { toast } from 'vue-sonner'
import axios from 'axios'
import { useRentalBookingStore } from './rentalbooking.store'
import { useRentalAddOnStore } from '../rentaladdson/rentaladdon.store'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'
import type { CreateRentalBookingRequest } from '@/interfaces/rentalbooking.interface'
import type { Vehicle } from '@/interfaces/vehicle.interface'

// Endpoint API backend
const API_BASE = import.meta.env.VITE_API_URL || ''
const searchVehicleUrl = `${API_BASE}/vehicle/search-available`

// Interface DTO untuk pencarian
export interface SearchVehiclesRequest {
  includeDriver: boolean
  pickUpLocation: string
  dropOffLocation: string
  pickUpTime: string
  dropOffTime: string
  capacityNeeded: number
  transmissionNeeded: string
}

// Interface untuk hasil pencarian (Backend WAJIB menyertakan calculatedPrice)
export interface VehicleSearchResult extends Vehicle {
  calculatedPrice: number // (jumlah hari * harga sewa) + (jumlah hari * 100000 jika driver)
}

export const useBookingWizardStore = defineStore('bookingWizard', () => {
  // Gunakan store yang sudah ada
  const rentalBookingStore = useRentalBookingStore()
  const addOnStore = useRentalAddOnStore()

  // --- STATE ---

  // Langkah 1: Kriteria Pencarian
  const searchRequest = ref<SearchVehiclesRequest>({
    includeDriver: false,
    pickUpLocation: '',
    dropOffLocation: '',
    pickUpTime: new Date().toISOString().slice(0, 16), // Default: sekarang
    dropOffTime: new Date(Date.now() + 86400000).toISOString().slice(0, 16), // Default: besok
    capacityNeeded: 4,
    transmissionNeeded: 'MANUAL',
  })

  // Langkah 1: Hasil Pencarian
  const availableVehicles = ref<VehicleSearchResult[]>([])
  const isLoadingSearch = ref(false)
  const selectedVehicleId = ref<string | null>(null)

  // Langkah 2: Pilihan Add-On
  const selectedAddOnIds = ref<string[]>([])

  // --- GETTERS ---

  // Menghitung jumlah hari, dibulatkan ke atas
  const bookingDays = computed(() => {
    try {
      const pickUp = new Date(searchRequest.value.pickUpTime).getTime()
      const dropOff = new Date(searchRequest.value.dropOffTime).getTime()
      if (dropOff <= pickUp) return 0

      const diffInMs = dropOff - pickUp
      const diffInHours = diffInMs / (1000 * 60 * 60)
      return Math.ceil(diffInHours / 24) // Dibulatkan ke atas
    } catch {
      return 0
    }
  })

  // Mengambil objek kendaraan yang dipilih
  const selectedVehicle = computed(() => {
    return availableVehicles.value.find((v) => v.id === selectedVehicleId.value)
  })

  // Menghitung detail harga (untuk ditampilkan di UI)
  const priceDetails = computed(() => {
    const days = bookingDays.value
    if (!selectedVehicle.value || days <= 0) {
      console.log('[PriceDetails] No vehicle selected or invalid days:', {
        hasVehicle: !!selectedVehicle.value,
        days,
      })
      return { vehiclePrice: 0, driverPrice: 0, addOnsPrice: 0, grandTotal: 0 }
    }

    // Recalculate based on current state, jangan depend pada calculatedPrice dari backend
    // karena user bisa ubah includeDriver/date setelah search
    const vehiclePrice = selectedVehicle.value.price * days
    const driverPrice = searchRequest.value.includeDriver ? 100000 * days : 0

    // Hitung harga Add-On (HARGA ADDON ADALAH FLAT, BUKAN PER HARI)
    const addOnsPrice = addOnStore.addOns
      .filter((addon) => selectedAddOnIds.value.includes(addon.id))
      .reduce((total, addon) => total + addon.price, 0)

    const grandTotal = vehiclePrice + driverPrice + addOnsPrice

    console.log('[PriceDetails] Calculated:', {
      vehicleId: selectedVehicle.value.id,
      vehicleBasePrice: selectedVehicle.value.price,
      days,
      vehiclePrice,
      driverPrice,
      addOnsPrice,
      grandTotal,
    })

    return {
      vehiclePrice,
      driverPrice,
      addOnsPrice,
      grandTotal,
    }
  })

  // --- ACTIONS ---

  /**
   * (Langkah 1) Mencari kendaraan yang tersedia.
   * Ini MEMBUTUHKAN ENDPOINT BARU DI BACKEND.
   */
  async function searchAvailableVehicles() {
    isLoadingSearch.value = true
    availableVehicles.value = []
    selectedVehicleId.value = null

    // ========== VALIDASI FRONTEND ==========

    // 1. Validasi waktu pengambilan dan pengembalian
    if (bookingDays.value <= 0) {
      toast.error('Waktu pengembalian harus setelah waktu pengambilan.')
      isLoadingSearch.value = false
      return
    }

    // 2. Validasi lokasi pickup dan dropoff harus terisi
    if (!searchRequest.value.pickUpLocation || !searchRequest.value.dropOffLocation) {
      toast.error('Lokasi pengambilan dan pengembalian harus diisi.')
      isLoadingSearch.value = false
      return
    }

    // 3. Validasi kapasitas harus > 0
    if (!searchRequest.value.capacityNeeded || searchRequest.value.capacityNeeded <= 0) {
      toast.error('Kapasitas yang dibutuhkan harus lebih dari 0.')
      isLoadingSearch.value = false
      return
    }

    // 4. Validasi transmission harus dipilih
    if (!searchRequest.value.transmissionNeeded) {
      toast.error('Jenis transmisi harus dipilih.')
      isLoadingSearch.value = false
      return
    }

    // 5. Validasi waktu pengambilan tidak boleh di masa lalu
    const pickUpTime = new Date(searchRequest.value.pickUpTime)
    const now = new Date()
    if (pickUpTime < now) {
      toast.error('Waktu pengambilan tidak boleh di masa lalu.')
      isLoadingSearch.value = false
      return
    }

    // ========== END VALIDASI ==========

    try {
      if (!API_BASE) {
        toast.error('Konfigurasi VITE_API_URL belum di-set.')
        return
      }

      toast.loading('Mencari kendaraan yang tersedia...')
      // Endpoint: POST /vehicle/search-available
      console.log('[BookingWizard] Search URL:', searchVehicleUrl)
      console.log('[BookingWizard] Search payload:', { ...searchRequest.value })

      const response = await axios.post<
        CommonResponseInterface<VehicleSearchResult[]> | VehicleSearchResult[]
      >(searchVehicleUrl, searchRequest.value)

      console.log('[BookingWizard] Search response status:', response.status)
      console.log('[BookingWizard] Search response data:', response.data)

      // Normalisasi bentuk response agar lebih toleran terhadap variasi backend
      let list: VehicleSearchResult[] = []
      const body: any = response.data as any

      if (Array.isArray(body)) {
        list = body as VehicleSearchResult[]
      } else if (Array.isArray(body?.data)) {
        list = body.data as VehicleSearchResult[]
      } else if (Array.isArray(body?.result)) {
        list = body.result as VehicleSearchResult[]
      } else if (Array.isArray(body?.payload)) {
        list = body.payload as VehicleSearchResult[]
      } else {
        // Jika backend mengembalikan objek tunggal, bungkus sebagai array
        if (body && typeof body === 'object' && Object.keys(body).length > 0) {
          console.warn('[BookingWizard] Unexpected response shape, wrapping as array')
          list = [body as VehicleSearchResult]
        }
      }

      availableVehicles.value = list

      toast.dismiss()
      if (list.length === 0) {
        // Pesan lebih informatif tentang kenapa tidak ada kendaraan
        const pickUp = searchRequest.value.pickUpLocation
        const dropOff = searchRequest.value.dropOffLocation

        if (pickUp !== dropOff) {
          toast.info(
            `Tidak ada kendaraan yang tersedia.\n\nTidak ada vendor yang beroperasi di kedua lokasi: ${pickUp} dan ${dropOff}.`,
          )
        } else {
          toast.info(
            `Tidak ada kendaraan yang tersedia di ${pickUp} dengan kriteria yang Anda pilih.`,
          )
        }
      } else {
        toast.success(`${list.length} kendaraan ditemukan.`)
      }
    } catch (error: any) {
      toast.dismiss()
      console.error('❌ searchAvailableVehicles error:', error)
      console.error('Error details:', {
        message: error?.message,
        status: error?.response?.status,
        statusText: error?.response?.statusText,
        url: error?.config?.url,
        data: error?.response?.data,
      })
      // Error toast already shown by axios interceptor with backend message
    } finally {
      isLoadingSearch.value = false
    }
  }

  /**
   * (Langkah 2) Menyimpan seluruh booking
   */
  async function saveBooking(): Promise<boolean> {
    if (!selectedVehicle.value) {
      toast.error('Tidak ada kendaraan yang dipilih.')
      return false
    }

    // Siapkan DTO untuk dikirim ke backend
    // Pastikan listOfAddOnIds SELALU array (tidak null/undefined)
    const payload: CreateRentalBookingRequest = {
      vehicleId: selectedVehicle.value.id,
      pickUpTime: searchRequest.value.pickUpTime,
      dropOffTime: searchRequest.value.dropOffTime,
      pickUpLocation: searchRequest.value.pickUpLocation,
      dropOffLocation: searchRequest.value.dropOffLocation,
      capacityNeeded: searchRequest.value.capacityNeeded,
      transmissionNeeded: searchRequest.value.transmissionNeeded,
      includeDriver: searchRequest.value.includeDriver,
      listOfAddOnIds: Array.isArray(selectedAddOnIds.value) ? selectedAddOnIds.value : [],
    }

    console.log('[BookingWizard] Save booking payload', {
      vehicleId: payload.vehicleId,
      pickUpLocation: payload.pickUpLocation,
      dropOffLocation: payload.dropOffLocation,
      includeDriver: payload.includeDriver,
      capacityNeeded: payload.capacityNeeded,
      transmissionNeeded: payload.transmissionNeeded,
      addOnCount: payload.listOfAddOnIds.length,
    })

    // Panggil action createBooking dari store Anda yang sudah ada
    const result = await rentalBookingStore.createBooking(payload)

    if (result) {
      // Reset wizard setelah sukses
      resetWizard()
      return true
    }
    return false
  }

  function selectVehicle(id: string) {
    selectedVehicleId.value = id
  }

  function resetWizard() {
    // Reset state ke awal
    searchRequest.value = {
      includeDriver: false,
      pickUpLocation: '',
      dropOffLocation: '',
      pickUpTime: new Date().toISOString().slice(0, 16),
      dropOffTime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      capacityNeeded: 4,
      transmissionNeeded: 'MANUAL',
    }
    availableVehicles.value = []
    selectedVehicleId.value = null
    selectedAddOnIds.value = []
  }

  return {
    searchRequest,
    availableVehicles,
    isLoadingSearch,
    selectedVehicleId,
    selectedAddOnIds,
    bookingDays,
    selectedVehicle,
    priceDetails,
    searchAvailableVehicles,
    selectVehicle,
    saveBooking,
    resetWizard,
  }
})
