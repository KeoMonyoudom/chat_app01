// import axios from 'axios'

// export default axios.create({ baseURL: '/api' })
import axios from 'axios'

// Determine backend base URL
let BASE_URL

// If running inside Docker, use service name 'backend' (from docker-compose.yml)
if (window.location.hostname === 'frontend-1') {
  BASE_URL = 'http://mango:4000/api'
} else {
  // Local development
  BASE_URL = 'http://localhost:4000/api'
}

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true
})

export default api
