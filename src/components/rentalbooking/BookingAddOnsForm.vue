<script setup lang="ts">
import VButton from '@/components/common/VButton.vue'

export interface AddOnItem {
  id: string
  name: string
  price: number
}

export interface PriceDetails {
  vehiclePrice: number
  driverPrice: number
  addOnsPrice: number
  grandTotal: number
}

const props = defineProps<{
  addOns: AddOnItem[]
  modelValue: string[]
  priceDetails?: PriceDetails
  bookingDays?: number
  includeDriver?: boolean
  saving?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
  (e: 'save'): void
  (e: 'cancel'): void
}>()

function toggle(id: string) {
  const set = new Set(props.modelValue || [])
  if (set.has(id)) set.delete(id)
  else set.add(id)
  emit('update:modelValue', Array.from(set))
}

function isChecked(id: string) {
  return (props.modelValue || []).includes(id)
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
  <div class="space-y-6">
    <h3 class="text-lg font-medium text-gray-900">Choose Add-Ons</h3>

    <div v-if="addOns.length === 0" class="text-center py-8 text-gray-500">
      No add-ons available.
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="addon in addOns"
        :key="addon.id"
        class="flex items-center justify-between p-3 border rounded-lg"
      >
        <label :for="addon.id" class="flex items-center gap-3 cursor-pointer flex-1">
          <input
            type="checkbox"
            :id="addon.id"
            :checked="isChecked(addon.id)"
            @change="toggle(addon.id)"
            class="h-4 w-4 rounded border-gray-300 text-pink-600 focus:ring-pink-500"
          />
          <span>{{ addon.name }}</span>
        </label>
        <span class="font-medium text-green-700">{{ formatCurrency(addon.price) }}</span>
      </div>
    </div>

    <div v-if="priceDetails" class="p-4 bg-gray-100 rounded-lg mt-6 space-y-2">
      <h4 class="font-bold">Booking Price Details</h4>

      <div class="flex justify-between">
        <span>Vehicle Price ({{ bookingDays }} day(s))</span>
        <span>{{ formatCurrency(priceDetails.vehiclePrice) }}</span>
      </div>

      <div v-if="includeDriver" class="flex justify-between">
        <span>Driver ({{ bookingDays }} day(s))</span>
        <span>{{ formatCurrency(priceDetails.driverPrice) }}</span>
      </div>

      <div v-if="priceDetails.addOnsPrice > 0" class="flex justify-between">
        <span>Add-ons</span>
        <span>{{ formatCurrency(priceDetails.addOnsPrice) }}</span>
      </div>

      <hr class="border-gray-300" />

      <div class="flex justify-between font-bold text-lg pt-1">
        <span>Grand Total</span>
        <span>{{ formatCurrency(priceDetails.grandTotal) }}</span>
      </div>
    </div>

    <div class="flex justify-between gap-4 mt-8 pt-6 border-t">
      <VButton
        type="button"
        @click="emit('cancel')"
        class="bg-gray-600 hover:bg-gray-700 text-white"
      >
        Back
      </VButton>
      <VButton
        type="button"
        @click="emit('save')"
        :is-loading="saving"
        class="bg-green-600 hover:bg-green-700 text-white"
      >
        Save
      </VButton>
    </div>
  </div>
</template>
