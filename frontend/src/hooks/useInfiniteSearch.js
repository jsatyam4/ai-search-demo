import { useState, useCallback } from 'react'
import { searchDocuments } from '../services/api'

export const useInfiniteSearch = () => {
    const [results, setResults] = useState(null)
    const [allDocuments, setAllDocuments] = useState([])
    const [loading, setLoading] = useState(false)
    const [loadingMore, setLoadingMore] = useState(false)
    const [error, setError] = useState(null)
    const [hasMore, setHasMore] = useState(true)
    const [currentPage, setCurrentPage] = useState(0)
    const [currentQuery, setCurrentQuery] = useState('')
    const [currentOptions, setCurrentOptions] = useState({})

    const search = async (query, options = {}) => {
        setLoading(true)
        setError(null)
        setCurrentQuery(query)
        setCurrentOptions(options)
        setCurrentPage(0)
        setAllDocuments([])

        try {
            const searchResults = await searchDocuments(query, {
                ...options,
                size: 20,
                from: 0
            })
            
            setResults(searchResults)
            setAllDocuments(searchResults.documents)
            setHasMore(searchResults.documents.length === 20)
        } catch (err) {
            setError(err)
            setResults(null)
            setAllDocuments([])
        } finally {
            setLoading(false)
        }
    }

    const loadMore = useCallback(async () => {
        if (loadingMore || !hasMore || !currentQuery) return

        setLoadingMore(true)
        const nextPage = currentPage + 1

        try {
            const searchResults = await searchDocuments(currentQuery, {
                ...currentOptions,
                size: 20,
                from: nextPage * 20
            })

            setAllDocuments(prev => [...prev, ...searchResults.documents])
            setCurrentPage(nextPage)
            setHasMore(searchResults.documents.length === 20)
            
            // Update total results
            setResults(prev => ({
                ...prev,
                total: searchResults.total,
                documents: [...allDocuments, ...searchResults.documents]
            }))
        } catch (err) {
            setError(err)
        } finally {
            setLoadingMore(false)
        }
    }, [currentQuery, currentOptions, currentPage, loadingMore, hasMore, allDocuments])

    const reset = () => {
        setResults(null)
        setAllDocuments([])
        setError(null)
        setLoading(false)
        setLoadingMore(false)
        setHasMore(true)
        setCurrentPage(0)
        setCurrentQuery('')
    }

    return {
        results: results ? { ...results, documents: allDocuments } : null,
        loading,
        loadingMore,
        error,
        hasMore,
        search,
        loadMore,
        reset
    }
}