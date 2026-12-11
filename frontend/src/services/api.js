// import axios from 'axios'

// // Uses the Vite proxy locally and the configured API URL in deployed environments.
// const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'http://localhost:5000')
// const api = axios.create({ baseURL: API_URL, headers: { 'Content-Type': 'application/json' } })
// // Adds the saved login token to each request that calls a protected API route.
// api.interceptors.request.use((config) => {
//   const token = localStorage.getItem('hw_token') || sessionStorage.getItem('hw_token')
//   if (token) config.headers.Authorization = 'Bearer ' + token
//   return config
// })

// // Clears an expired or invalid session so protected pages return to sign-in.
// api.interceptors.response.use((response) => response, (error) => {
//   if (error.response?.status === 401) {
//     const hadSession = Boolean(localStorage.getItem('hw_token') || sessionStorage.getItem('hw_token'))
//     localStorage.removeItem('hw_token')
//     sessionStorage.removeItem('hw_token')
//     localStorage.removeItem('hw_user')
//     sessionStorage.removeItem('hw_user')
//     if (hadSession) window.dispatchEvent(new Event('herwellness:unauthorized'))
//   }
//   return Promise.reject(error)
// })

// export default api

import axios from 'axios'

// Local development uses the Vite proxy.
// Production uses the deployed Render backend URL.
const API_URL = import.meta.env.VITE_API_URL || ''

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Attach the saved login token to protected requests.
api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem('hw_token') ||
    sessionStorage.getItem('hw_token')

  if (token) {
    config.headers.Authorization = 'Bearer ' + token
  }

  return config
})

// Clear expired or invalid sessions.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadSession = Boolean(
        localStorage.getItem('hw_token') ||
        sessionStorage.getItem('hw_token')
      )

      localStorage.removeItem('hw_token')
      sessionStorage.removeItem('hw_token')
      localStorage.removeItem('hw_user')
      sessionStorage.removeItem('hw_user')

      if (hadSession) {
        window.dispatchEvent(new Event('herwellness:unauthorized'))
      }
    }

    return Promise.reject(error)
  }
)

export default api









