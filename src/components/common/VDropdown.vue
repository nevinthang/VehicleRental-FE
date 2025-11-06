<script setup lang="ts">
import { ref, computed, watch } from 'vue'

interface DropdownOption {
  value: string | number
  label: string
}

const props = withDefaults(
  defineProps<{
    id?: string
    label?: string
    name?: string
    modelValue?: string | number
    options: DropdownOption[]
    placeholder?: string
    disabled?: boolean
    required?: boolean
  }>(),
  {
    id: () => `dropdown-${Math.random().toString(36).substr(2, 9)}`,
    label: '',
    name: '',
    modelValue: '',
    placeholder: 'Select an option...',
    disabled: false,
    required: false,
  },
)

const emit = defineEmits(['update:modelValue'])

// Debug: Log options when they change
watch(
  () => props.options,
  (newOptions) => {
    console.log(`[VDropdown ${props.label}] Options updated:`, newOptions)
  },
  { immediate: true, deep: true },
)

const handleInput = (e: Event) => {
  const target = e.target as HTMLSelectElement
  if (target) {
    emit('update:modelValue', target.value)
  }
}

const selectedOption = computed(() => {
  return props.options.find((option) => option.value === props.modelValue)
})
</script>

<template>
  <div class="flex flex-col gap-1 w-full">
    <label :for="id" v-if="label" class="text-sm font-medium text-gray-700">
      {{ label }}
      <span v-if="options.length > 0" class="text-xs text-gray-500"
        >({{ options.length }} opsi)</span
      >
    </label>
    <select
      :id="id"
      :name="name"
      :value="modelValue"
      :disabled="disabled"
      :required="required"
      @input="handleInput"
      class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-pink-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
    >
      <option value="" disabled>
        {{ options.length === 0 ? 'Loading...' : placeholder }}
      </option>
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
    <!-- Debug info (hapus nanti) -->
    <small v-if="options.length === 0" class="text-red-500"> ⚠️ No options available </small>
  </div>
</template>

<style scoped></style>
