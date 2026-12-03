import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    Accept: 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('awanbase_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem('awanbase_token'))
      localStorage.removeItem('awanbase_token')
      localStorage.removeItem('awanbase_user')
      if (hadToken) {
        window.dispatchEvent(new Event('awanbase:unauthorized'))
      }
    }
    return Promise.reject(error)
  }
)

export async function downloadAuthorizedPdf(endpoint, filename) {
  const response = await api.get(endpoint, { responseType: 'blob' })
  const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

export default api
