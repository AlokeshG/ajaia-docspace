
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

export function setCurrentUser(email) {
  api.defaults.headers.common['X-User-Email'] = email
}

setCurrentUser('owner@docspace.com')

export default api
