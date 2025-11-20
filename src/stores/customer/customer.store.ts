import type {
  Customer,
  CustomerRequest,
  UpdateCustomerRequest,
} from '@/interfaces/customer.interface'
import { defineStore } from 'pinia'
import axios from 'axios'
import { toast } from 'vue-sonner'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'
import { handleAuthError, getAuthToken } from '@/lib/auth'
import { useRouter } from 'vue-router'

const baseCustomerUrl = import.meta.env.VITE_API_URL + '/customers'

export const useCustomerStore = defineStore('customer', {
  state: () => ({
    customers: [] as Customer[],
    loading: false,
    error: null as null | string,
  }),
  actions: {
    async fetchCustomers() {
      this.loading = true
      this.error = null
      const router = useRouter()
      const token = getAuthToken()
      try {
        const response = await axios.get<CommonResponseInterface<Customer[]>>(baseCustomerUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        this.customers = response.data.data
        if (this.customers.length === 0) {
          toast.warning('Data customer kosong')
        } else {
          toast.success('Data customer berhasil dimuat')
        }
        return response.data.data
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat memuat customer: ${this.error}`)
      } finally {
        this.loading = false
      }
    },

    async getCustomerById(customerId: string) {
      this.loading = true
      this.error = null
      const router = useRouter()
      const token = getAuthToken()
      try {
        const response = await axios.get<CommonResponseInterface<Customer>>(
          `${baseCustomerUrl}/${customerId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        )
        return response.data.data
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat memuat customer: ${this.error}`)
        return null
      } finally {
        this.loading = false
      }
    },

    async createCustomer(customerData: CustomerRequest) {
      this.loading = true
      this.error = null
      const router = useRouter()
      const token = getAuthToken()

      try {
        const response = await axios.post<CommonResponseInterface<Customer>>(
          `${baseCustomerUrl}/create`,
          customerData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        )
        if (response.status === 201) {
          this.customers.push(response.data.data)
          toast.success('Customer berhasil dibuat')
          return response.data.data
        } else if (response.status === 400) {
          toast.warning(
            'Gagal membuat customer: Data tidak valid atau ada kesalahan pada permintaan.',
          )
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat membuat customer: ${this.error}`)
      } finally {
        this.loading = false
      }
    },

    async updateCustomer(customerData: UpdateCustomerRequest) {
      this.loading = true
      this.error = null
      const router = useRouter()
      const token = getAuthToken()

      console.log('Updating customer with data:', customerData)

      try {
        const response = await axios.put<CommonResponseInterface<Customer>>(
          `${baseCustomerUrl}/update`,
          customerData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        )

        if (response.status === 200) {
          const idx = this.customers.findIndex((c) => c.id === customerData.id)
          if (idx !== -1) {
            this.customers[idx] = response.data.data
          }
          toast.success('Customer berhasil diperbarui')
          return response.data.data
        } else if (response.status === 400) {
          toast.warning(
            'Gagal memperbarui customer: Data tidak valid atau ada kesalahan pada permintaan.',
          )
        } else if (response.status === 404) {
          toast.warning(
            'Customer tidak ditemukan: Data customer yang akan diperbarui tidak ditemukan.',
          )
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          console.error('Update customer error response:', error.response.data)
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat memperbarui customer: ${this.error}`)
      } finally {
        this.loading = false
      }
    },

    async deleteCustomer(customerId: string) {
      this.loading = true
      this.error = null
      const router = useRouter()
      const token = getAuthToken()
      try {
        const response = await axios.delete<CommonResponseInterface<Customer>>(
          `${baseCustomerUrl}/delete/${customerId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        )
        if (response.status === 200) {
          await this.fetchCustomers()
          toast.success('Customer berhasil dihapus: Data customer telah berhasil dihapus.')
        } else if (response.status === 404) {
          toast.warning(
            'Customer tidak ditemukan: Data customer yang akan dihapus tidak ditemukan.',
          )
        }
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          await handleAuthError(error.response.status, router)
        }
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat menghapus customer: ${this.error}`)
      } finally {
        this.loading = false
      }
    },
  },
})
