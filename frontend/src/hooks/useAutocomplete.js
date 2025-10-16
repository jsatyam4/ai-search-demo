import { useState, useEffect } from 'react'
import { getAutocomplete } from '../services/api'

export const useAutocomplete = (query) => {
    const [suggestions, setSuggestions] = useState([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        const fetchSuggestions = async () => {
            if (!query || query.length < 2) {
                setSuggestions([])
                return
            }

            setLoading(true)
            try {
                const results = await getAutocomplete(query)
                setSuggestions(results)
            } catch (error) {
                console.error('Autocomplete failed:', error)
                setSuggestions([])
            } finally {
                setLoading(false)
            }
        }

        const timeoutId = setTimeout(fetchSuggestions, 300)
        return () => clearTimeout(timeoutId)
    }, [query])

    return { suggestions, loading }
}