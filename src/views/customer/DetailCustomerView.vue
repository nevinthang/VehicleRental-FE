<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { format } from 'date-fns'
import VButton from '@/components/common/VButton.vue'
import type { Customer } from '@/interfaces/customer.interface'
import { useCustomerStore } from '@/stores/customer/customer.store'

const route = useRoute()
const router = useRouter()

const customerStore = useCustomerStore()

const { id: customerId } = route.params as { id: string }

const customer = ref(undefined as undefined | Customer)

const getCustomer = async () => {
  const getCustomerResponse = await customerStore.getCustomerById(customerId as string)
  customer.value = getCustomerResponse ?? undefined
}

onMounted(async () => {
  await getCustomer()
  if (!customer.value) {
    router.replace('/customers')
  }
})
</script>

<template>
  <main class="w-full min-h-screen bg-pink-500/20 pt-24 py-10 px-4 overflow-y-auto">
    <div
      class="mx-auto w-full max-w-3xl flex flex-col gap-4 bg-white drop-shadow-xl p-6 md:p-8 rounded-2xl divide-y"
    >
      <div class="w-full flex justify-between">
        <h1 class="text-pink-600 font-bold text-xl">Detail Customer</h1>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 pt-6">
        <div>
          <span class="text-sm text-gray-500">Nama Lengkap</span>
          <p class="text-lg font-bold">{{ customer?.name }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Username</span>
          <p class="text-lg font-bold">{{ customer?.username }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Email</span>
          <p class="text-lg font-bold">{{ customer?.email }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">No. Telepon</span>
          <p class="text-lg font-bold">{{ customer?.phoneNumber }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Role</span>
          <p class="text-lg font-bold">{{ customer?.roleName }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Gender</span>
          <p class="text-lg font-bold">{{ customer?.gender }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Lokasi</span>
          <p class="text-lg font-bold">{{ customer?.location }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Nickname</span>
          <p class="text-lg font-bold">{{ customer?.nickname }}</p>
        </div>
        <div class="md:col-span-2">
          <span class="text-sm text-gray-500">Bio</span>
          <p class="text-lg font-bold">{{ customer?.bio }}</p>
        </div>
        <div class="md:col-span-2">
          <span class="text-sm text-gray-500">Hobi</span>
          <p class="text-lg font-bold">{{ customer?.hobbies?.join(', ') || '-' }}</p>
        </div>
        <div class="md:col-span-2">
          <span class="text-sm text-gray-500">Minat</span>
          <p class="text-lg font-bold">{{ customer?.interests?.join(', ') || '-' }}</p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Dibuat Pada</span>
          <p class="text-lg font-bold">
            {{ customer ? format(new Date(customer.createdAt), 'dd MMMM yyyy') : '-' }}
          </p>
        </div>
        <div>
          <span class="text-sm text-gray-500">Terakhir Diperbarui</span>
          <p class="text-lg font-bold">
            {{ customer ? format(new Date(customer.updatedAt), 'dd MMMM yyyy') : '-' }}
          </p>
        </div>
      </div>
      <div class="flex gap-4 pt-6">
        <VButton @click="router.back()" class="bg-slate-600 hover:bg-slate-800 text-white"
          >Kembali</VButton
        >
      </div>
    </div>
  </main>
</template>

<style scoped></style>
