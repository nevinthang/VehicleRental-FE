<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import { h, ref, resolveComponent, computed, onMounted } from 'vue'
import VButton from '@/components/common/VButton.vue'
import VDataTable from '@/components/common/VDataTable.vue'
import VInput from '@/components/common/VInput.vue'
import VDropdown from '@/components/common/VDropdown.vue'
import { useVehicleStore } from '@/stores/vehicle/vehicle.store'
import type { Vehicle } from '@/interfaces/vehicle.interface'

const vehicleStore = useVehicleStore()

const searchTerm = ref('')
const selectedType = ref('')

const columns: ColumnDef<Vehicle>[] = [
  {
    accessorKey: 'No',
    header: 'No',
    cell: (info) => info.row.index + 1,
  },
  {
    accessorKey: 'id',
    header: 'ID',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'type',
    header: 'Type',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'brand',
    header: 'Brand',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'model',
    header: 'Model',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'capacity',
    header: 'Capacity',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'price',
    header: 'Price/day',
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
      const vehicle = info.row.original
      const RouterLink = resolveComponent('RouterLink')

      return h('div', { class: 'flex gap-2 w-full' }, [
        h(
          RouterLink,
          // Ganti rute
          { to: `/vehicles/${vehicle.id}`, class: 'flex-1' },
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

const vehicleTypeOptions = computed(() => {
  const types = new Set(vehicleStore.vehicles.map((v) => v.type))

  const options = Array.from(types).map((type) => ({
    label: type, 
    value: type, 
  }))

  return [{ label: 'Semua Tipe', value: '' }, ...options]
})

const filteredData = computed(() => {
  let data = vehicleStore.vehicles

  if (selectedType.value) {
    data = data.filter((vehicle) => vehicle.type === selectedType.value)
  }

  if (searchTerm.value) {
    const lowerSearch = searchTerm.value.toLowerCase()
    data = data.filter(
      (vehicle) =>
        vehicle.brand.toLowerCase().includes(lowerSearch) ||
        vehicle.model.toLowerCase().includes(lowerSearch) ||
        vehicle.id.toLowerCase().includes(lowerSearch) ||
        vehicle.licensePlate.toLowerCase().includes(lowerSearch) ||
        vehicle.status.toLowerCase().includes(lowerSearch) ||
        vehicle.type.toLowerCase().includes(lowerSearch),
    )
  }

  return data
})

onMounted(async () => {
  if (vehicleStore.vehicles.length === 0) {
    await vehicleStore.fetchAllVehicles()
  }
})
</script>

<template>
  <main class="flex items-center justify-center w-full min-h-screen bg-gray-50">
    <div class="px-4 md:px-12 py-10 md:py-20 w-full">
      <div class="flex flex-col gap-6">
        <div class="flex justify-start">
          <RouterLink to="/vehicles/create">
            <VButton class="add-button">Tambah Vehicle Baru</VButton>
          </RouterLink>
        </div>

        <div class="flex flex-col md:flex-row gap-4 p-4 bg-white rounded-lg shadow-sm">
          <div class="flex-1">
            <VInput
              v-model="searchTerm"
              label="Cari Kendaraan"
            />
          </div>
          <div class="flex-1 md:max-w-xs">
            <VDropdown
              v-model="selectedType"
              label="Filter Tipe Kendaraan"
              placeholder="Pilih Tipe"
              :options="vehicleTypeOptions"
            />
          </div>
        </div>
        <div v-if="vehicleStore.isLoadingList" class="text-center py-10">
          <p class="text-lg text-gray-500">Memuat data vehicles...</p>
        </div>

        <div
          v-else-if="!vehicleStore.isLoadingList && !filteredData.length"
          class="text-center py-10"
        >
          <p class="text-lg text-gray-500">
            Tidak ada data kendaraan yang cocok dengan kriteria Anda.
          </p>
        </div>

        <VDataTable v-else :data="filteredData" :columns="columns" :page-size="10" />
      </div>
    </div>
  </main>
</template>

<style scoped>
@reference "@/assets/main.css";

.add-button {
  @apply bg-pink-600 hover:bg-pink-700 text-white font-medium px-6 py-2 rounded-lg transition-colors;
}
</style>
