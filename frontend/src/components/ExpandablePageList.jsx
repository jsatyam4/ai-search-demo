import { useState } from 'react'
import { Box, Button, CircularProgress, Typography, Paper, Chip } from '@mui/material'
import { ExpandMore, ArrowForward } from '@mui/icons-material'
import { searchMorePages } from '../services/api'

const ExpandablePageList = ({ document, searchTerm, isNeuralSearch, initialPages }) => {
    const [expanded, setExpanded] = useState(false)
    const [allPages, setAllPages] = useState(initialPages)
    const [loading, setLoading] = useState(false)
    const [currentFrom, setCurrentFrom] = useState(initialPages.length)
    
    const hasMore = allPages.length < document.totalMatchingPages
    
    const loadMorePages = async () => {
        if (loading || !hasMore) return
        
        setLoading(true)
        try {
            const morePages = await searchMorePages(document.id, searchTerm, {
                from: currentFrom,
                size: 10,
                neural: isNeuralSearch
            })
            
            setAllPages(prev => [...prev, ...morePages.pages])
            setCurrentFrom(prev => prev + morePages.pages.length)
        } catch (error) {
            console.error('Failed to load more pages:', error)
        } finally {
            setLoading(false)
        }
    }
    
    const renderHighlightedText = (text, highlights = []) => {
        if (!highlights || highlights.length === 0) {
            return text
        }

        const highlightedText = highlights[0]
        const parts = highlightedText.split(/(<mark>.*?<\/mark>)/g)
        
        return (
            <span>
                {parts.map((part, index) => {
                    if (part.startsWith('<mark>') && part.endsWith('</mark>')) {
                        const cleanText = part.replace(/<\/?mark>/g, '')
                        return (
                            <mark 
                                key={index} 
                                style={{ 
                                    backgroundColor: isNeuralSearch ? '#e1bee7' : '#fff59d', 
                                    fontWeight: 'bold',
                                    padding: '2px 4px',
                                    borderRadius: '2px'
                                }}
                            >
                                {cleanText}
                            </mark>
                        )
                    }
                    return <span key={index}>{part}</span>
                })}
            </span>
        )
    }
    
    const renderContent = (page) => {
        // Remove the !isNeuralSearch condition
        if (page.highlights && page.highlights.length > 0) {  // ← CHANGED
            // Show highlights for both keyword and neural search
            return page.highlights.map((h, i) => (
                <Box key={i} sx={{ mb: 1 }}>
                    <Typography variant="body2" component="span">
                        ...{renderHighlightedText('', [h])}...
                    </Typography>
                </Box>
            ))
        } else {
            // No highlights - show excerpt
            const excerpt = page.content.substring(0, 400)
            return (
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                    {excerpt}
                    {page.content.length > 400 && '...'}
                    {isNeuralSearch && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontStyle: 'italic' }}>
                            💡 Matched by semantic similarity - highlights show query terms if present
                        </Typography>
                    )}
                </Typography>
            )
        }
    }
    
    return (
        <Box>
            {/* Show pages (initial or all if expanded) */}
            {allPages.map((page, idx) => (
                <Paper 
                    key={idx}
                    elevation={1}
                    sx={{ 
                        p: 2, 
                        mb: 1.5,
                        bgcolor: isNeuralSearch ? '#fafafa' : 'white',
                        borderLeft: `3px solid ${isNeuralSearch ? '#9c27b0' : '#1976d2'}`
                    }}
                >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ArrowForward fontSize="small" color="action" />
                            <Typography variant="subtitle2" color={isNeuralSearch ? 'secondary' : 'primary'}>
                                Page {page.pageNumber}
                            </Typography>
                        </Box>
                        <Chip 
    label={`Score: ${page.score ? page.score.toFixed(2) : 'N/A'}`}  // ← ADD FALLBACK
    size="small"
    color={isNeuralSearch ? 'secondary' : 'primary'}
    variant="outlined"
    sx={{ height: 22 }}
/>
                    </Box>
                    {renderContent(page)}
                </Paper>
            ))}
            
            {/* Expand/Load More button */}
            {hasMore && (
                <Box sx={{ textAlign: 'center', my: 2 }}>
                    <Button
                        variant="outlined"
                        size="small"
                        onClick={loadMorePages}
                        startIcon={loading ? <CircularProgress size={16} /> : <ExpandMore />}
                        disabled={loading}
                        color={isNeuralSearch ? 'secondary' : 'primary'}
                    >
                        {loading ? 'Loading...' : 
                         `Load more pages (${allPages.length} of ${document.totalMatchingPages})`}
                    </Button>
                </Box>
            )}
            
            {!hasMore && allPages.length > 0 && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1 }}>
                    All {document.totalMatchingPages} matching pages shown
                </Typography>
            )}
        </Box>
    )
}

export default ExpandablePageList