<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
// Impor 'computed' dari 'vue'
import { h, ref, resolveComponent, computed, onMounted } from 'vue'
import VButton from '@/components/common/VButton.vue'
import VDataTable from '@/components/common/VDataTable.vue'
// Impor komponen filter Anda
import VInput from '@/components/common/VInput.vue'
// Ganti store
import { useRentalBookingStore } from '@/stores/rentalbooking/rentalbooking.store' // <-- DIUBAH
// Ganti interface
import type { RentalBooking } from '@/interfaces/rentalbooking.interface' // <-- DIUBAH

const bookingStore = useRentalBookingStore() // <-- DIUBAH

// --- STATE LOKAL UNTUK FILTER ---
// Ref untuk menampung kata kunci pencarian
const searchTerm = ref('')
// Filter tipe dihapus

// --- KOLOM DATA TABLE (DIUBAH TOTAL) ---
const columns: ColumnDef<RentalBooking>[] = [
  {
    accessorKey: 'id',
    header: 'Booking ID',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'vehicleId',
    header: 'Vehicle ID',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'pickUpTime',
    header: 'Waktu Pick Up',
    cell: (info) => {
      // Format tanggal dan waktu
      const dateTime = new Date(info.getValue() as string)
      return dateTime.toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    },
  },
  {
    accessorKey: 'dropOffTime',
    header: 'Waktu Drop Off',
    cell: (info) => {
      // Format tanggal dan waktu
      const dateTime = new Date(info.getValue() as string)
      return dateTime.toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    },
  },
  {
    accessorKey: 'pickUpLocation',
    header: 'Lokasi Pick Up',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'totalPrice',
    header: 'Total Harga',
    cell: (info) => {
      // Format harga ke Rupiah
      const price = info.getValue() as number
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
      }).format(price)
    },
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: (info) => {
      // Ganti variabel
      const booking = info.row.original
      const RouterLink = resolveComponent('RouterLink')

      return h('div', { class: 'flex gap-2 w-full' }, [
        h(
          RouterLink,
          // Ganti rute
          { to: `/bookings/${booking.id}`, class: 'flex-1' }, // <-- DIUBAH
          {
            default: () =>
              h(
                VButton,
                { class: 'w-full bg-blue-500 hover:bg-blue-600 text-white' },
                { default: () => 'Detail' },
              ),
          },
        ),
      ])
    },
  },
]

// --- LOGIKA FILTER ---

// Opsi dropdown dihapus

// 2. Buat computed property untuk data yang sudah difilter (hanya search)
const filteredData = computed(() => {
  let data = bookingStore.bookings // <-- DIUBAH

  // Filter 2: Berdasarkan Search Term (jika searchTerm ada isinya)
  if (searchTerm.value) {
    const lowerSearch = searchTerm.value.toLowerCase()
    data = data.filter(
      (
        booking, // <-- DIUBAH
      ) =>
        booking.id.toLowerCase().includes(lowerSearch) ||
        booking.vehicleId.toLowerCase().includes(lowerSearch) ||
        booking.pickUpLocation.toLowerCase().includes(lowerSearch) ||
        booking.status.toLowerCase().includes(lowerSearch),
    )
  }

  return data
})

// --- MOUNTED (DIUBAH) ---
onMounted(async () => {
  // Hanya fetch jika data kosong
  if (bookingStore.bookings.length === 0) {
    // Ganti action
    await bookingStore.fetchAllBookings()
  }
})
</script>

<template>
  <main class="flex items-center justify-center w-full min-h-screen bg-gray-50">
    <div class="px-4 md:px-12 py-10 md:py-20 w-full">
      <div class="flex flex-col gap-6">
        <div class="flex justify-start gap-3">
          <RouterLink to="/bookings/create">
            <VButton
              class="bg-pink-600 hover:bg-pink-700 text-white font-medium px-4 py-2 rounded-lg"
              >Tambah Booking Baru</VButton
            >
          </RouterLink>
          <RouterLink to="/bookings/statistics">
            <VButton
              class="bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg"
              >Statistics</VButton
            >
          </RouterLink>
        </div>

        <div class="flex flex-col md:flex-row gap-4 p-4 bg-white rounded-lg shadow-sm">
          <div class="flex-1">
            <VInput
              id="searchTerm"
              v-model="searchTerm"
              label="Cari Booking (ID, Vehicle, Lokasi, Status)"
              placeholder="Masukkan kata kunci..."
              :clearable="true"
            />
          </div>
        </div>

        <div v-if="bookingStore.isLoadingList" class="text-center py-10">
          <p class="text-lg text-gray-500">Memuat data bookings...</p>
        </div>

        <div
          v-else-if="!bookingStore.isLoadingList && !filteredData.length"
          class="text-center py-10"
        >
          <p class="text-lg text-gray-500">
            Tidak ada data booking yang cocok dengan kriteria Anda.
          </p>
        </div>

        <VDataTable v-else :data="filteredData" :columns="columns" :page-size="10" />
      </div>
    </div>
  </main>
</template>

<style scoped></style>
