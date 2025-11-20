<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import { h, resolveComponent, computed, ref } from 'vue'
import VButton from '@/components/common/VButton.vue'
import VDataTable from '@/components/common/VDataTable.vue'
import VSelect from '@/components/common/VSelect.vue'
import { useCustomerStore } from '@/stores/customer/customer.store'
import { onMounted } from 'vue'
import type { Customer } from '@/interfaces/customer.interface'
import { UserRole } from '@/lib/rbac'
import { format } from 'date-fns'

const customerStore = useCustomerStore()

const columns: ColumnDef<Customer>[] = [
  {
    accessorKey: 'username',
    header: 'Username',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'name',
    header: 'Name',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'email',
    header: 'Email',
    cell: (info) => info.getValue(),
  },
  {
    accessorKey: 'createdAt',
    header: 'Registered At',
    cell: (info) => {
      const date = info.getValue() as Date
      return date ? format(new Date(date), 'HH:mm-dd-MM-yyyy') : '-'
    },
  },
]

onMounted(async () => {
  await customerStore.fetchCustomers()
})

// Filter by roleName
const selectedRole = ref<string>('')
const roleOptions = Object.values(UserRole)

const filteredData = computed(() => {
  const list = customerStore.customers || []
  if (!selectedRole.value) return list
  return list.filter((c: Customer) => String(c.roleName || '').toUpperCase() === selectedRole.value)
})
</script>

<template>
  <main class="flex items-center justify-center w-full min-h-screen bg-gray-50">
    <div class="px-4 md:px-12 py-10 md:py-20 w-full">
      <div class="flex flex-col gap-6">
        <div class="mb-4">
          <h1 class="text-2xl font-bold text-gray-800">Daftar Customer</h1>
          <p class="text-gray-600 mt-1">Kelola data customer yang terdaftar</p>
        </div>
        <div class="flex justify-end items-end gap-4 flex-wrap">
          <div class="w-full md:w-64">
            <VSelect id="roleFilter" label="Filter Peran" v-model="selectedRole">
              <option value="">Semua Peran</option>
              <option v-for="role in roleOptions" :key="role" :value="role">{{ role }}</option>
            </VSelect>
          </div>
        </div>

        <VDataTable :data="filteredData" :columns="columns" :page-size="10" />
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
