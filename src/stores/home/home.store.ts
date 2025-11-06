import type { Home } from '@/interfaces/home.interface'
import { defineStore } from 'pinia'
import axios from 'axios'
import { toast } from 'vue-sonner'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'

const baseHomeUrl = import.meta.env.VITE_API_URL + '/home'

// 1. Tentukan bentuk (shape) dari state
export interface HomeState {
  stats: Home | null
  isLoading: boolean
}

// 2. Definisikan store
export const useHomeStore = defineStore('home', {
  // 3. STATE: Tempat data disimpan
  state: (): HomeState => ({
    stats: null,
    isLoading: false,
  }),

  // 4. GETTERS: Data turunan (opsional)
  getters: {
    /** Cek apakah data statistik sudah ada */
    hasStats: (state) => state.stats !== null,
  },

  // 5. ACTIONS: Fungsi untuk mengubah state
  actions: {
    /**
     * Mengambil data statistik dari endpoint /api/home/stats
     * dan menampilkan toast notifikasi.
     */
    async fetchHomeStats() {
      // Mencegah panggilan ganda jika sedang loading
      if (this.isLoading) return

      this.isLoading = true

      // Definisikan promise untuk toast
      const promise = () =>
        new Promise<Home>(async (resolve, reject) => {
          try {
            // Panggil endpoint /api/home/stats
            const response = await axios.get<CommonResponseInterface<Home>>(`${baseHomeUrl}/stats`)

            // Cek 'status' dari DTO respons kustom Anda
            if (response.data && response.data.status === 200 && response.data.data) {
              // SUKSES: simpan data ke state
              this.stats = response.data.data
              // Resolve promise agar toast sukses tampil
              resolve(response.data.data)
            } else {
              // GAGAL (dari API): lempar error
              reject(new Error(response.data?.message || 'Gagal memuat data statistik.'))
            }
          } catch (error: any) {
            // GAGAL (jaringan/server error):
            // Ambil pesan error dari respons axios jika ada
            const message =
              error.response?.data?.message || error.message || 'Terjadi kesalahan pada server.'
            reject(new Error(message))
          }
        })

      // Jalankan promise dengan toast.promise
      // Ini akan otomatis menampilkan loading, success, atau error
      toast.promise(promise(), {
        loading: 'Mengambil data statistik...',
        success: (data) => {
          // 'data' adalah apa yang di-resolve dari promise
          return 'Statistik berhasil dimuat!'
        },
        error: (err) => {
          // 'err' adalah Error yang di-reject
          return err.message // Tampilkan pesan error di toast
        },
        finally: () => {
          // Pastikan isLoading false setelah selesai
          this.isLoading = false
        },
      })
    },

    /**
     * Aksi untuk membersihkan state (misal: saat logout)
     */
    clearHomeStats() {
      this.stats = null
    },
  },
})


