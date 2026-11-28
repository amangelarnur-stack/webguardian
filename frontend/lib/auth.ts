'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  api,
  ApiError,
  getToken,
  removeToken,
  setRefreshToken,
  setToken,
} from './api'
import type {
  AuthTokens,
  LoginCredentials,
  RegisterPayload,
  User,
} from './types'

type ApiUser = Partial<User> & {
  id: string
  email: string
  full_name?: string | null
  is_verified?: boolean
}

function normalizeUser(user: ApiUser): User {
  return {
    ...user,
    id: user.id,
    email: user.email,
    name: user.name ?? user.full_name ?? '',
    role: user.role ?? 'member',
    is_active: user.is_active ?? true,
    email_verified: user.email_verified ?? user.is_verified ?? false,
    created_at: user.created_at ?? '',
    updated_at: user.updated_at ?? '',
  }
}

export interface AuthContextValue {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<User>
  register: (payload: RegisterPayload) => Promise<User>
  logout: () => Promise<void>
  refreshUser: () => Promise<User | null>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const token = getToken()
    if (!token) {
      setUser(null)
      return null
    }

    try {
      const currentUser = normalizeUser(await api.get<ApiUser>('/auth/me'))
      setUser(currentUser)
      return currentUser
    } catch (error) {
      if (ApiError.isApiError(error) && error.status === 401) {
        removeToken()
        setUser(null)
      }
      return null
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    async function hydrateSession() {
      const token = getToken()
      if (!token) {
        if (isMounted) {
          setUser(null)
          setIsLoading(false)
        }
        return
      }

      try {
        const currentUser = normalizeUser(await api.get<ApiUser>('/auth/me'))
        if (isMounted) {
          setUser(currentUser)
        }
      } catch {
        removeToken()
        if (isMounted) {
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void hydrateSession()

    return () => {
      isMounted = false
    }
  }, [])

  const login = useCallback(async (credentials: LoginCredentials): Promise<User> => {
    setIsLoading(true)
    try {
      const response = await api.post<AuthTokens>('/auth/login', credentials, {
        skipAuth: true,
      })

      setToken(response.access_token)
      if (response.refresh_token) {
        setRefreshToken(response.refresh_token)
      }

      const authenticatedUser = normalizeUser(
        await api.get<ApiUser>('/auth/me')
      )
      setUser(authenticatedUser)
      return authenticatedUser
    } finally {
      setIsLoading(false)
    }
  }, [])

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    setIsLoading(true)
    try {
      // Registration now returns tokens directly (auto-login)
      const response = await api.post<AuthTokens>(
        '/auth/register',
        {
          email: payload.email,
          full_name: payload.name,
          password: payload.password,
        },
        { skipAuth: true }
      )

      setToken(response.access_token)
      if (response.refresh_token) {
        setRefreshToken(response.refresh_token)
      }

      const registeredUser = normalizeUser(
        await api.get<ApiUser>('/auth/me')
      )
      setUser(registeredUser)
      return registeredUser
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    try {
      if (getToken()) {
        await api.post<void>('/auth/logout')
      }
    } catch {
      // Clear local session even if backend logout fails
    } finally {
      removeToken()
      setUser(null)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser]
  )

  return React.createElement(AuthContext.Provider, { value }, children)
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
