import type { LoginRequest } from '../../interfaces/auth.interface'
import type { CommonResponseInterface } from '@/interfaces/common.response.interface'
import type { CurrentUser } from '@/interfaces/profile.interface'
import { defineStore } from 'pinia'
import axios from 'axios'
import { toast } from 'vue-sonner'

import { setLocalStorage, clearLocalStorage, getLocalStorage } from '@/lib/auth'

const basePostUrl = import.meta.env.VITE_API_URL + '/auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as CurrentUser | null,
    token: null as string | null,
    loading: false,
    error: null as string | null,
  }),

  actions: {
    // Initialize auth state from localStorage
    initializeAuth() {
      const storedToken = getLocalStorage<string>('token')
      const storedUser = getLocalStorage<CurrentUser>('user')

      if (storedToken && storedUser) {
        this.token = storedToken
        this.user = storedUser
        console.log('Auth state restored from localStorage:', {
          userId: storedUser.id,
          username: storedUser.username,
        })
      } else {
        console.log('No auth state found in localStorage')
      }
    },

    // user login
    async login(payload: LoginRequest) {
      try {
        this.loading = true
        const response = await axios.post<CommonResponseInterface<{ token: string } & CurrentUser>>(
          `${basePostUrl}/login`,
          payload,
        )

        const respData = response.data.data
        console.log('Login response data:', respData)

        if (!respData || !respData.token) {
          throw new Error('Invalid login response: missing token')
        }

        this.token = respData.token

        // Extract user data (remove token field)
        const { token, ...userFields } = respData

        // Validate user has required fields
        if (!userFields.id || !userFields.username) {
          console.error('Invalid user data from login response:', userFields)
          throw new Error('Invalid login response: missing user id or username')
        }

        this.user = userFields as CurrentUser
        console.log('User authenticated:', {
          id: this.user.id,
          username: this.user.username,
          email: this.user.email,
        })

        toast.success(response.data.message || 'Login successful')
        this.error = null

        // Store token and user in localStorage
        setLocalStorage('token', this.token)
        setLocalStorage('user', this.user)
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat login: ${this.error}`)
        console.error('Login error:', error)
      } finally {
        this.loading = false
      }
    },

    async logout() {
      try {
        this.loading = true

        clearLocalStorage()
        this.user = null
        this.token = null

        console.log('User logged out, auth state cleared')
        toast.success('Logout successful')
        this.error = null
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'Unknown error'
        toast.error(`Error saat logout: ${this.error}`)
      } finally {
        this.loading = false
      }
    },
  },

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    userId: (state) => state.user?.id,
    userName: (state) => state.user?.name,
    userRole: (state) => state.user?.roleName,
  },
})
