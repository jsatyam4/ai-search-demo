import axios from 'axios'

const API_BASE_URL = '/api'

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000
})

// Request interceptor
api.interceptors.request.use(
    (config) => {
        console.log(`Making ${config.method.toUpperCase()} request to ${config.url}`)
        return config
    },
    (error) => {
        return Promise.reject(error)
    }
)

// Response interceptor
api.interceptors.response.use(
    (response) => {
        return response
    },
    (error) => {
        console.error('API Error:', error.response?.data || error.message)
        return Promise.reject(error)
    }
)

export const uploadFile = async (file) => {
    const formData = new FormData()
    formData.append('file', file)

    const response = await api.post('/upload', formData, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    })

    return response.data
}

export const searchDocuments = async (query, options = {}) => {
    const params = {
        q: query,
        ...options
    }

    const response = await api.get('/search', { params })
    return response.data
}

export const getAutocomplete = async (query) => {
    const response = await api.get('/autocomplete', {
        params: { q: query }
    })
    return response.data.suggestions
}

// Add this after the existing exports

export const chat = async (message) => {
    const response = await api.post('/chat', {
        message
    })
    return response.data
}

export const searchMorePages = async (documentId, query, options = {}) => {
    const { from = 0, size = 10, neural = false } = options
    
    const response = await api.get('/search/document-pages', {
        params: { documentId, q: query, from, size, neural }
    })
    
    return response.data
}

// Add after searchDocuments function
export const hybridSearch = async (query, options = {}) => {
    const { size = 10, from = 0 } = options
    const response = await api.get('/search/hybrid', {
        params: { q: query, size, from }
    })
    return response.data
}

export const getAllDocuments = async () => {
    const response = await api.get('/documents')
    return response.data
}

export const deleteDocument = async (documentId) => {
    const response = await api.delete(`/documents/${documentId}`)
    return response.data
}

export const getHealth = async () => {
    const response = await api.get('/health')
    return response.data
}

export default api