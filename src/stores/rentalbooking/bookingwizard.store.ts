import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { toast } from 'vue-sonner'
import axios from 'axios'
import { useRentalBookingStore } from './rentalbooking.store'
import { useRentalAddOnStore } from '../rentaladdson/rentaladdon.store'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'
import type { CreateRentalBookingRequest } from '@/interfaces/rentalbooking.interface'
import type { Vehicle } from '@/interfaces/vehicle.interface'

const API_BASE = import.meta.env.VITE_API_URL || ''
const searchVehicleUrl = `${API_BASE}/vehicle/search-available`

export interface SearchVehiclesRequest {
  includeDriver: boolean
  pickUpLocation: string
  dropOffLocation: string
  pickUpTime: string
  dropOffTime: string
  capacityNeeded: number
  transmissionNeeded: string
}

export interface VehicleSearchResult extends Vehicle {
  calculatedPrice: number 
}

export const useBookingWizardStore = defineStore('bookingWizard', () => {
  const rentalBookingStore = useRentalBookingStore()
  const addOnStore = useRentalAddOnStore()

  function toLocalDateTimeInput(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0')
    const year = date.getFullYear()
    const month = pad(date.getMonth() + 1)
    const day = pad(date.getDate())
    const hours = pad(date.getHours())
    const minutes = pad(date.getMinutes())
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  function parseLocalDateTimeToTs(val: string): number {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(val)
    if (!m) return NaN
    const [, ys, ms, ds, hs, mins] = m
    return new Date(Number(ys), Number(ms) - 1, Number(ds), Number(hs), Number(mins)).getTime()
  }

  const nowLocal = toLocalDateTimeInput(new Date())
  const tomorrowLocal = toLocalDateTimeInput(new Date(Date.now() + 86400000))

  const searchRequest = ref<SearchVehiclesRequest>({
    includeDriver: false,
    pickUpLocation: '',
    dropOffLocation: '',
    pickUpTime: nowLocal,
    dropOffTime: tomorrowLocal,
    capacityNeeded: 4,
    transmissionNeeded: 'MANUAL',
  })

  const availableVehicles = ref<VehicleSearchResult[]>([])
  const isLoadingSearch = ref(false)
  const selectedVehicleId = ref<string | null>(null)

  const selectedAddOnIds = ref<string[]>([])

  const bookingDays = computed(() => {
    try {
      const pickUp = parseLocalDateTimeToTs(searchRequest.value.pickUpTime)
      const dropOff = parseLocalDateTimeToTs(searchRequest.value.dropOffTime)
      if (isNaN(pickUp) || isNaN(dropOff)) return 0
      if (dropOff <= pickUp) return 0

      const diffInMs = dropOff - pickUp
      const diffInHours = diffInMs / (1000 * 60 * 60)
      return Math.ceil(diffInHours / 24)
    } catch {
      return 0
    }
  })

  const selectedVehicle = computed(() => {
    return availableVehicles.value.find((v) => v.id === selectedVehicleId.value)
  })

  const priceDetails = computed(() => {
    const days = bookingDays.value
    if (!selectedVehicle.value || days <= 0) {
      console.log('[PriceDetails] No vehicle selected or invalid days:', {
        hasVehicle: !!selectedVehicle.value,
        days,
      })
      return { vehiclePrice: 0, driverPrice: 0, addOnsPrice: 0, grandTotal: 0 }
    }

    const vehiclePrice = selectedVehicle.value.price * days
    const driverPrice = searchRequest.value.includeDriver ? 100000 * days : 0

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

  async function searchAvailableVehicles() {
    isLoadingSearch.value = true
    availableVehicles.value = []
    selectedVehicleId.value = null

    const pickUpTs = parseLocalDateTimeToTs(searchRequest.value.pickUpTime)
    const dropOffTs = parseLocalDateTimeToTs(searchRequest.value.dropOffTime)
    if (isNaN(pickUpTs) || isNaN(dropOffTs)) {
      toast.error('Format waktu tidak valid.')
      isLoadingSearch.value = false
      return
    }
    if (dropOffTs <= pickUpTs) {
      toast.error('Waktu pengembalian harus setelah waktu pengambilan (jam & menit ikut dihitung).')
      isLoadingSearch.value = false
      return
    }

    if (!searchRequest.value.pickUpLocation || !searchRequest.value.dropOffLocation) {
      toast.error('Lokasi pengambilan dan pengembalian harus diisi.')
      isLoadingSearch.value = false
      return
    }

    if (!searchRequest.value.capacityNeeded || searchRequest.value.capacityNeeded <= 0) {
      toast.error('Kapasitas yang dibutuhkan harus lebih dari 0.')
      isLoadingSearch.value = false
      return
    }

    if (!searchRequest.value.transmissionNeeded) {
      toast.error('Jenis transmisi harus dipilih.')
      isLoadingSearch.value = false
      return
    }

    const pickUpTsForPastCheck = parseLocalDateTimeToTs(searchRequest.value.pickUpTime)
    const nowTs = Date.now()
    if (!isNaN(pickUpTsForPastCheck) && pickUpTsForPastCheck < nowTs) {
      toast.error('Waktu pengambilan tidak boleh di masa lalu.')
      isLoadingSearch.value = false
      return
    }

    try {
      if (!API_BASE) {
        toast.error('Konfigurasi VITE_API_URL belum di-set.')
        return
      }

      toast.loading('Mencari kendaraan yang tersedia...')
      console.log('[BookingWizard] Search URL:', searchVehicleUrl)
      console.log('[BookingWizard] Search payload:', { ...searchRequest.value })

      const response = await axios.post<
        CommonResponseInterface<VehicleSearchResult[]> | VehicleSearchResult[]
      >(searchVehicleUrl, searchRequest.value)

      console.log('[BookingWizard] Search response status:', response.status)
      console.log('[BookingWizard] Search response data:', response.data)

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
        if (body && typeof body === 'object' && Object.keys(body).length > 0) {
          console.warn('[BookingWizard] Unexpected response shape, wrapping as array')
          list = [body as VehicleSearchResult]
        }
      }

      availableVehicles.value = list

      toast.dismiss()
      if (list.length === 0) {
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
    } finally {
      isLoadingSearch.value = false
    }
  }

  async function saveBooking(): Promise<boolean> {
    if (!selectedVehicle.value) {
      toast.error('Tidak ada kendaraan yang dipilih.')
      return false
    }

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

    const result = await rentalBookingStore.createBooking(payload)

    if (result) {
      resetWizard()
      return true
    }
    return false
  }

  function selectVehicle(id: string) {
    selectedVehicleId.value = id
  }

  function resetWizard() {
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
