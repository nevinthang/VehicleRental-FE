import axios from 'axios'
import { toast } from 'vue-sonner'

// Configure default base URL
axios.defaults.baseURL = import.meta.env.VITE_API_URL || ''

// Response interceptor to handle errors globally
axios.interceptors.response.use(
  (response) => {
    // Return successful responses as-is
    return response
  },
  (error) => {
    // Extract business logic error message from backend
    const backendMessage = error?.response?.data?.message
    const statusCode = error?.response?.status
    const fallbackMessage = error?.message || 'Terjadi kesalahan yang tidak diketahui'

    let displayMessage = backendMessage || fallbackMessage

    // Special handling for validation errors (400 Bad Request with detailed field errors)
    if (statusCode === 400 && backendMessage && backendMessage.includes('Validation errors:')) {
      // Parse validation errors into user-friendly format
      try {
        // Extract field errors from message like:
        // "Validation errors: [Field error in object 'createVehicleRequestDTO' on field 'productionYear': ... default message [Production year must not exceed the current year], ...]"
        const errorMatches = backendMessage.matchAll(/default message \[([^\]]+)\]/g)
        const errorMessages = Array.from(errorMatches, (m: RegExpMatchArray) => m[1])

        if (errorMessages.length > 0) {
          displayMessage = 'Validasi gagal:\n• ' + errorMessages.join('\n• ')
        }
      } catch (parseError) {
        // If parsing fails, use original message
        console.warn('Failed to parse validation errors:', parseError)
      }
    }

    // Add status code context for non-backend errors
    if (!backendMessage && statusCode) {
      const statusMessages: Record<number, string> = {
        400: 'Permintaan tidak valid',
        401: 'Anda tidak memiliki akses. Silakan login.',
        403: 'Akses ditolak',
        404: 'Data tidak ditemukan',
        409: 'Konflik data',
        500: 'Kesalahan server internal',
        502: 'Server tidak dapat dijangkau',
        503: 'Layanan tidak tersedia',
      }
      displayMessage = statusMessages[statusCode] || `Error ${statusCode}: ${fallbackMessage}`
    }

    // Log for debugging
    console.error('[Axios Error]', {
      url: error?.config?.url,
      method: error?.config?.method,
      status: statusCode,
      backendMessage,
      displayMessage,
    })

    // Show user-friendly toast notification
    toast.error(displayMessage)

    // Re-throw with enhanced message for stores to catch if needed
    error.userMessage = displayMessage
    return Promise.reject(error)
  },
)

export default axios
