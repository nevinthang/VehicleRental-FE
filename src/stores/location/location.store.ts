import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'
import { toast } from 'vue-sonner'

// Create dedicated axios instance for wilayah.id (bypass default baseURL)
const wilayahAxios = axios.create({
  baseURL: '', // No baseURL to avoid double prefix
})

// Wilayah.id API - Data Wilayah Administrasi Pemerintahan Indonesia
// Dokumentasi: https://wilayah.id
// Gunakan Vite proxy untuk bypass CORS: /api-wilayah → https://wilayah.id/api
const WILAYAH_API_URL = '/api-wilayah'

// 1. Definisikan interface sesuai wilayah.id API response
export interface Province {
  code: string
  name: string
}

export interface Regency {
  code: string
  name: string
}

export interface District {
  code: string
  name: string
}

export interface Village {
  code: string
  name: string
}

// 2. Response wrapper dari wilayah.id
interface WilayahApiResponse<T> {
  data: T[]
  meta: {
    administrative_area_level: number
    updated_at: string
  }
}

interface ProvinceResponse extends WilayahApiResponse<Province> {}
interface RegencyResponse extends WilayahApiResponse<Regency> {}
interface DistrictResponse extends WilayahApiResponse<District> {}
interface VillageResponse extends WilayahApiResponse<Village> {}

export const useLocationStore = defineStore('location', () => {
  // 3. State akan menyimpan daftar Provinsi
  const provinces = ref<Province[]>([])
  const isLoading = ref(false)

  // 4. Fungsi untuk mengambil SEMUA provinsi di Indonesia
  async function fetchAllProvinces() {
    if (provinces.value.length > 0) return // Gunakan cache jika ada
    if (isLoading.value) return // Mencegah panggilan ganda

    isLoading.value = true

    try {
      // Ambil semua provinsi
      toast.loading('Mengambil data provinsi...')

      const provinceResponse = await wilayahAxios.get<ProvinceResponse>(
        `${WILAYAH_API_URL}/provinces.json`,
      )
      console.log('📍 Province Response:', provinceResponse.data)

      const provinceData = provinceResponse.data.data

      if (!provinceData || provinceData.length === 0) {
        throw new Error('Gagal mengambil data provinsi.')
      }

      console.log(`📍 Found ${provinceData.length} provinces`, provinceData.slice(0, 5))

      // Urutkan berdasarkan abjad
      provinceData.sort((a, b) => a.name.localeCompare(b.name))

      provinces.value = provinceData
      toast.dismiss()
      toast.success(`Berhasil memuat ${provinceData.length} Provinsi.`)
    } catch (error: any) {
      toast.dismiss()
      toast.error(error.message || 'Gagal mengambil data provinsi.')
      console.error('❌ Error fetching provinces:', error)
    } finally {
      isLoading.value = false
    }
  }

  return { provinces, isLoading, fetchAllProvinces }
})
