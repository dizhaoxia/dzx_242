import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use(
  (config) => {
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    if (error.response) {
      return Promise.reject(error.response.data)
    }
    return Promise.reject({ message: '网络错误，请稍后重试' })
  }
)

export const registrationApi = {
  create: (data) => api.post('/registrations', data),
  checkUnique: (field, value) => api.get(`/registrations/check?field=${field}&value=${value}`),
  getByToken: (token) => api.get(`/registrations/ticket/${token}`),
  list: (params) => api.get('/registrations', { params }),
  exportCSV: (params) => api.get('/registrations/export', { params, responseType: 'blob' })
}

export const eventApi = {
  list: () => api.get('/events'),
  get: (id) => api.get(`/events/${id}`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`),
  setCurrent: (id) => api.post(`/events/${id}/set-current`)
}

export const statsApi = {
  getDashboard: () => api.get('/stats/dashboard'),
  getRealtime: () => api.get('/stats/realtime')
}

export const settingsApi = {
  getTheme: () => api.get('/settings/theme'),
  updateTheme: (data) => api.put('/settings/theme', data)
}

export const signInApi = {
  submit: (qrcode_token) => api.post('/sign-in', { qrcode_token }),
  getDashboard: (params) => api.get('/sign-in/dashboard', { params }),
  getLogs: (params) => api.get('/sign-in/logs', { params }),
  exportCSV: (params) => api.get('/sign-in/export', { params, responseType: 'blob' })
}

export default api
