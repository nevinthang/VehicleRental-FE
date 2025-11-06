<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useVehicleStore } from '@/stores/vehicle/vehicle.store'
import VButton from '@/components/common/VButton.vue'
import VehicleDetailItem from '@/components/vehicle/VehicleDetailItem.vue'
import type { Vehicle } from '@/interfaces/vehicle.interface'

// Inisialisasi router dan store
const route = useRoute()
const router = useRouter()
const vehicleStore = useVehicleStore()

// Ambil ID dari URL
const vehicleId = route.params.id as string

// State untuk loading delete
const isDeleting = ref(false)

// Ambil data vehicle dari store
const vehicle = computed(() => vehicleStore.currentVehicle)
const isLoading = computed(() => vehicleStore.isLoadingDetail)

// --- Helper Functions ---

const goBack = () => {
  router.go(-1) // Kembali ke halaman sebelumnya
}

const formatCurrency = (value: number) => {
  if (!value && value !== 0) return 'N/A'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value)
}

const formatCapacity = (value: number) => {
  if (!value) return 'N/A'
  return `${value} orang`
}

const statusClass = (status: string) => {
  switch (status) {
    case 'AVAILABLE':
      return 'text-green-600 font-medium'
    case 'UNAVAILABLE':
      return 'text-red-600 font-medium'
    case 'MAINTENANCE':
      return 'text-yellow-600 font-medium'
    default:
      return 'text-gray-600'
  }
}

const isRented = computed(() => {
  // Tombol akan mati jika statusnya adalah 'IN USE'
  return vehicle.value?.status === 'IN USE'
})

// --- Logic ---

const handleDelete = async () => {
  if (!vehicle.value) return

  // (BARU) Cek tambahan, meskipun tombol seharusnya mati
  if (isRented.value) {
    alert('Tidak bisa menghapus kendaraan yang sedang disewa.')
    return
  }

  // Konfirmasi sebelum hapus
  if (!confirm('Apakah Anda yakin ingin menghapus kendaraan ini?')) {
    return
  }

  isDeleting.value = true
  // **BERUBAH** (menggunakan ID dari variable, bukan vehicle.value.id)
  const success = await vehicleStore.deleteVehicle(vehicleId)
  isDeleting.value = false

  if (success) {
    // Jika berhasil, kembali ke halaman daftar
    router.push('/vehicles')
  }
}

// Ambil data saat komponen dimuat
onMounted(async () => {
  await vehicleStore.fetchVehicleById(vehicleId)
})
</script>

<template>
  <main class="flex items-start justify-center w-full min-h-screen bg-gray-50 py-10 md:py-20">
    <div class="px-4 w-full max-w-5xl">
      <div v-if="isLoading && !isDeleting" class="text-center py-20">
        <p class="text-lg text-gray-500">Memuat data kendaraan...</p>
      </div>

      <div v-else-if="!vehicle && !isLoading" class="text-center py-20">
        <h2 class="text-2xl font-bold text-gray-800">Vehicle Tidak Ditemukan</h2>
        <p class="text-gray-500 mt-2">Data kendaraan dengan ID ini tidak ada.</p>
        <VButton @click="goBack" class="mt-6 bg-gray-700 hover:bg-gray-800 text-white">
          Kembali
        </VButton>
      </div>

      <div v-else-if="vehicle" class="flex flex-col gap-6">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h1 class="text-3xl font-bold text-gray-800">Vehicle Details</h1>
          <div class="flex gap-2 w-full md:w-auto">
            <template v-if="!isRented">
              <RouterLink :to="`/vehicles/${vehicle.id}/edit`" class="flex-1 md:flex-none">
                <VButton class="w-full bg-green-500 text-white hover:bg-green-600">
                  Update Vehicle
                </VButton>
              </RouterLink>
            </template>
            <template v-else>
              <VButton
                class="flex-1 md:flex-none w-full bg-green-500 text-white"
                :disabled="true"
                title="Tidak bisa update saat kendaraan sedang disewa"
              >
                Update Vehicle
              </VButton>
            </template>
            <VDeleteVehicleButton
              class="flex-1 md:flex-none bg-red-500 hover:bg-red-600 text-white"
              :is-loading="isDeleting"
              :disabled="isRented"
              :title="isRented ? 'Tidak bisa hapus saat kendaraan sedang disewa' : ''"
              @click="handleDelete"
            >
              Delete Vehicle
            </VDeleteVehicleButton>
          </div>
        </div>

        <div
          class="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 bg-white p-8 rounded-lg shadow-sm border border-gray-200"
        >
          <VehicleDetailItem label="Vehicle ID">{{ vehicle.id }}</VehicleDetailItem>
          <VehicleDetailItem label="Vehicle Type">{{ vehicle.type }}</VehicleDetailItem>
          <VehicleDetailItem label="Vehicle Model">{{ vehicle.model }}</VehicleDetailItem>
          <VehicleDetailItem label="Location">{{ vehicle.location }}</VehicleDetailItem>
          <VehicleDetailItem label="Capacity">{{
            formatCapacity(vehicle.capacity)
          }}</VehicleDetailItem>
          <VehicleDetailItem label="Fuel Type">{{ vehicle.fuelType }}</VehicleDetailItem>
          <VehicleDetailItem label="Status">
            <span :class="statusClass(vehicle.status)">{{ vehicle.status }}</span>
          </VehicleDetailItem>

          <VehicleDetailItem label="Vendor Name">{{ vehicle.rentalVendorName }}</VehicleDetailItem>
          <VehicleDetailItem label="Vehicle Brand">{{ vehicle.brand }}</VehicleDetailItem>
          <VehicleDetailItem label="Vehicle Production Year">{{
            vehicle.productionYear
          }}</VehicleDetailItem>
          <VehicleDetailItem label="License Plate">{{ vehicle.licensePlate }}</VehicleDetailItem>
          <VehicleDetailItem label="Transmission">{{ vehicle.transmission }}</VehicleDetailItem>
          <VehicleDetailItem label="Price per Day">{{
            formatCurrency(vehicle.price)
          }}</VehicleDetailItem>
        </div>

        <div class="mt-2">
          <VButton @click="goBack" class="w-full bg-gray-700 hover:bg-gray-800 text-white">
            Back
          </VButton>
        </div>
      </div>
    </div>
  </main>
</template>
