import { useCallback, useEffect, useState } from 'react'
import api from '../lib/api'
import { AuthContext } from './authContext'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('awanbase_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('awanbase_token'))
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('awanbase_token')))
  const [publicSettings, setPublicSettings] = useState({
    brand_name: 'AwanBase',
    brand_tagline: 'Portal Layanan Domain & Hosting Transparan untuk Bisnis Anda',
    support_whatsapp: '6281234567890',
    invoice_email: 'billing@awanbase.id',
    invoice_due_hours: 24,
  })

  const refreshPublicSettings = useCallback(async () => {
    try {
      const res = await api.get('/public/settings')
      if (res.data?.settings) {
        setPublicSettings((prev) => ({ ...prev, ...res.data.settings }))
      }
    } catch {
      // keep sensible defaults
    }
  }, [])

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('awanbase_token')
    if (!activeToken) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const res = await api.get('/auth/me')
      const nextUser = res.data.user
      setUser(nextUser)
      localStorage.setItem('awanbase_user', JSON.stringify(nextUser))
      return nextUser
    } catch {
      localStorage.removeItem('awanbase_token')
      localStorage.removeItem('awanbase_user')
      setToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    api
      .get('/public/settings')
      .then((res) => {
        if (active && res.data?.settings) {
          setPublicSettings((prev) => ({ ...prev, ...res.data.settings }))
        }
      })
      .catch(() => {
        // keep sensible defaults
      })

    const activeToken = localStorage.getItem('awanbase_token')
    if (activeToken) {
      api
        .get('/auth/me')
        .then((res) => {
          if (!active) return
          const nextUser = res.data.user
          setUser(nextUser)
          localStorage.setItem('awanbase_user', JSON.stringify(nextUser))
        })
        .catch(() => {
          if (!active) return
          localStorage.removeItem('awanbase_token')
          localStorage.removeItem('awanbase_user')
          setToken(null)
          setUser(null)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    const handleUnauthorized = () => {
      setToken(null)
      setUser(null)
    }
    window.addEventListener('awanbase:unauthorized', handleUnauthorized)
    return () => {
      active = false
      window.removeEventListener('awanbase:unauthorized', handleUnauthorized)
    }
  }, [])

  const persistSession = (nextToken, nextUser) => {
    localStorage.setItem('awanbase_token', nextToken)
    localStorage.setItem('awanbase_user', JSON.stringify(nextUser))
    setToken(nextToken)
    setUser(nextUser)
  }

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    persistSession(res.data.token, res.data.user)
    return res.data.user
  }

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload)
    persistSession(res.data.token, res.data.user)
    return res.data.user
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('awanbase_token')
      localStorage.removeItem('awanbase_user')
      setToken(null)
      setUser(null)
    }
  }

  const updateStoredUser = (nextUser) => {
    setUser(nextUser)
    localStorage.setItem('awanbase_user', JSON.stringify(nextUser))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        publicSettings,
        login,
        register,
        logout,
        refreshUser,
        refreshPublicSettings,
        updateStoredUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
