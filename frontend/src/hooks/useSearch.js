import { useState } from 'react'
import { searchDocuments } from '../services/api'

export const useSearch = () => {
    const [results, setResults] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)

    const search = async (query, options = {}) => {
        setLoading(true)
        setError(null)

        try {
            const searchResults = await searchDocuments(query, options)
            setResults(searchResults)
        } catch (err) {
            setError(err)
            setResults(null)
        } finally {
            setLoading(false)
        }
    }

    const reset = () => {
        setResults(null)
        setError(null)
        setLoading(false)
    }

    return {
        results,
        loading,
        error,
        search,
        reset
    }
}