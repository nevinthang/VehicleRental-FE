<script setup lang="ts">
import { computed } from 'vue'
import VInput from '@/components/common/VInput.vue'
import VDropdown from '@/components/common/VDropdown.vue'
import VButton from '@/components/common/VButton.vue'

export interface Criteria {
  includeDriver: boolean
  pickUpLocation: string
  dropOffLocation: string
  pickUpTime: string
  dropOffTime: string
  capacityNeeded: number | string
  transmissionNeeded: string
}

export interface VehicleResult {
  id: string
  brand: string
  model: string
  productionYear: number
  type: string
  capacity: number
  transmission: string
  location?: string
  price: number // Base price per day
  calculatedPrice: number // Initial calculated price from backend
}

const props = withDefaults(
  defineProps<{
    criteria: Criteria
    availableVehicles: VehicleResult[]
    isLoadingSearch?: boolean
    selectedVehicleId?: string | null
    bookingDays?: number
    // Options
    locationOptions?: { label: string; value: string }[]
    // Mode
    mode?: 'create' | 'update'
  }>(),
  {
    mode: 'create',
  },
)

const emit = defineEmits<{
  (e: 'update:criteria', value: Partial<Criteria>): void
  (e: 'search'): void
  (e: 'update:selectedVehicleId', value: string | null): void
  (e: 'proceed'): void
  (e: 'cancel'): void
}>()

function updateField<K extends keyof Criteria>(key: K, value: Criteria[K]) {
  // Emit only the changed field to avoid clobbering other fields in parent state
  emit('update:criteria', { [key]: value } as Partial<Criteria>)
}

function selectVehicle(id: string) {
  emit('update:selectedVehicleId', id)
}

const transmissionOptions = [
  { label: 'Manual', value: 'MANUAL' },
  { label: 'Automatic', value: 'AUTOMATIC' },
]

// Min datetime harus pakai waktu lokal (datetime-local tidak menyertakan zona)
const minDateTime = computed(() => {
  const now = new Date()
  const tzOffsetMs = now.getTimezoneOffset() * 60000
  return new Date(now.getTime() - tzOffsetMs).toISOString().slice(0, 16)
})

const selectedVehicle = computed(() => {
  return props.availableVehicles.find((v) => v.id === props.selectedVehicleId)
})

// Recalculate price based on current bookingDays and includeDriver
const calculatedPrice = computed(() => {
  if (!selectedVehicle.value || !props.bookingDays) return 0

  const vehiclePrice = selectedVehicle.value.price * props.bookingDays
  const driverPrice = props.criteria.includeDriver ? 100000 * props.bookingDays : 0

  return vehiclePrice + driverPrice
})

// Calculate price for any vehicle (used in vehicle list)
function calculateVehiclePrice(vehicle: VehicleResult): number {
  if (!props.bookingDays) return 0

  const vehiclePrice = vehicle.price * props.bookingDays
  const driverPrice = props.criteria.includeDriver ? 100000 * props.bookingDays : 0

  return vehiclePrice + driverPrice
}

function formatCurrency(val: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(val)
}
</script>

<template>
  <form @submit.prevent="emit('search')" class="space-y-6">
    <div class="flex items-center gap-2">
      <input
        type="checkbox"
        :checked="criteria.includeDriver"
        @change="updateField('includeDriver', ($event.target as HTMLInputElement).checked)"
        id="includeDriver"
        class="h-4 w-4 rounded border-gray-300 text-pink-600 focus:ring-pink-500"
      />
      <label for="includeDriver" class="font-medium text-gray-700">Include Driver?</label>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <VDropdown
        :model-value="criteria.pickUpLocation"
        @update:model-value="(val) => updateField('pickUpLocation', val as string)"
        label="Pick-up Location"
        :options="props.locationOptions || []"
        placeholder="Pilih lokasi..."
        required
      />
      <VDropdown
        :model-value="criteria.dropOffLocation"
        @update:model-value="(val) => updateField('dropOffLocation', val as string)"
        label="Drop-off Location"
        :options="props.locationOptions || []"
        placeholder="Pilih lokasi..."
        required
      />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <VInput
        id="pickUpTime"
        :model-value="criteria.pickUpTime"
        @update:model-value="(val) => updateField('pickUpTime', val as string)"
        label="Pick-up Time"
        type="datetime-local"
        :min="minDateTime"
        required
      />
      <VInput
        id="dropOffTime"
        :model-value="criteria.dropOffTime"
        @update:model-value="(val) => updateField('dropOffTime', val as string)"
        label="Drop-off Time"
        type="datetime-local"
        :min="criteria.pickUpTime"
        required
      />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <VInput
        id="capacityNeeded"
        :model-value="String(criteria.capacityNeeded)"
        @update:model-value="(val) => updateField('capacityNeeded', Number(val))"
        label="Capacity Needed"
        type="number"
        min="1"
        required
      />
      <div>
        <label class="text-sm font-medium text-gray-700">Transmission</label>
        <div class="flex gap-4 mt-2">
          <label
            v-for="opt in transmissionOptions"
            :key="opt.value"
            class="flex items-center gap-2"
          >
            <input
              type="radio"
              :value="opt.value"
              :checked="criteria.transmissionNeeded === opt.value"
              @change="updateField('transmissionNeeded', opt.value)"
              name="transmission"
              class="h-4 w-4 border-gray-300 text-pink-600 focus:ring-pink-500"
            />
            {{ opt.label }}
          </label>
        </div>
      </div>
    </div>

    <VButton
      type="submit"
      class="w-full bg-green-600 hover:bg-green-700 text-white"
      :is-loading="isLoadingSearch"
    >
      Search for Vehicles
    </VButton>
  </form>

  <div v-if="availableVehicles.length > 0" class="mt-8">
    <h3 class="text-lg font-semibold mb-3">Available Vehicles ({{ availableVehicles.length }})</h3>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div
        v-for="v in availableVehicles"
        :key="v.id"
        class="border rounded-lg p-4 bg-white shadow-sm"
      >
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-base font-semibold text-gray-900">
              {{ v.brand }} {{ v.model }} ({{ v.productionYear }})
            </p>
            <p class="text-sm text-gray-600">
              {{ v.type }} • {{ v.capacity }} seats • {{ v.transmission }}
            </p>
            <p class="text-xs text-gray-500">Location: {{ v.location }}</p>
          </div>
          <div class="text-right">
            <p class="text-pink-600 font-bold">
              {{ formatCurrency(calculateVehiclePrice(v)) }}
            </p>
            <p class="text-xs text-gray-500">for {{ bookingDays }} day(s)</p>
          </div>
        </div>
        <div class="mt-4 flex justify-end">
          <VButton
            type="button"
            @click="selectVehicle(v.id)"
            :class="
              selectedVehicleId === v.id
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
            "
          >
            {{ selectedVehicleId === v.id ? 'Selected' : 'Select' }}
          </VButton>
        </div>
      </div>
    </div>
  </div>

  <div v-if="selectedVehicleId" class="p-4 bg-gray-100 rounded-lg mt-6 space-y-2">
    <h4 class="font-semibold text-gray-800">Selected Vehicle</h4>
    <div class="text-sm text-gray-700">
      <!-- Parent can show more summary via slot if needed -->
      <slot name="selected-summary"></slot>
    </div>

    <!-- Price Summary -->
    <div v-if="selectedVehicle" class="mt-3 pt-3 border-t border-gray-300">
      <div class="flex justify-between items-center">
        <span class="text-sm font-medium text-gray-700">Total Price:</span>
        <div class="text-right">
          <div class="text-lg font-bold text-blue-700">
            {{ formatCurrency(calculatedPrice) }}
          </div>
          <div class="text-xs text-gray-600">for {{ bookingDays }} day(s)</div>
        </div>
      </div>
    </div>
  </div>

  <div v-if="mode === 'create'" class="flex justify-end gap-4 mt-8 pt-6 border-t">
    <VButton type="button" class="bg-gray-600 hover:bg-gray-700 text-white" @click="emit('cancel')">
      Cancel
    </VButton>
    <VButton
      type="button"
      class="bg-blue-600 hover:bg-blue-700 text-white"
      :disabled="!selectedVehicleId"
      @click="emit('proceed')"
    >
      Proceed to Add-ons
    </VButton>
  </div>
</template>
