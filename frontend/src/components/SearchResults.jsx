import { Box, Typography, Paper, Chip, Divider, Card, CardContent, Alert, Tooltip } from '@mui/material'
import { Description as DocumentIcon, Psychology, Info } from '@mui/icons-material'
import ExpandablePageList from './ExpandablePageList'

const SearchResults = ({ results, searchTerm, isNeuralSearch }) => {
    // Function to render highlighted text with proper formatting
    const renderHighlightedText = (text, highlights = []) => {
        if (!highlights || highlights.length === 0) {
            return text
        }

        // Use the first highlight if available
        const highlightedText = highlights[0]
        
        // Parse HTML with <em> tags for highlights
        const parts = highlightedText.split(/(<em>.*?<\/em>)/g)
        
        return (
            <span>
                {parts.map((part, index) => {
                    if (part.startsWith('<em>') && part.endsWith('</em>')) {
                        // Remove <em> tags and apply highlight styling
                        const cleanText = part.replace(/<\/?em>/g, '')
                        return (
                            <mark 
                                key={index} 
                                style={{ 
                                    backgroundColor: '#fff59d', 
                                    fontWeight: 'bold',
                                    padding: '2px 4px',
                                    borderRadius: '2px'
                                }}
                            >
                                {cleanText}
                            </mark>
                        )
                    }
                    return <span key={index}>{part.replace(/<\/?em>/g, '')}</span>
                })}
            </span>
        )
    }

    // Function to extract smart excerpt from content
    const extractRelevantExcerpt = (content, maxLength = 400) => {
        if (!content) return ''
        if (content.length <= maxLength) return content
        
        // Try to break at sentence boundaries
        const sentences = content.match(/[^.!?]+[.!?]+/g) || [content]
        let excerpt = ''
        
        for (const sentence of sentences) {
            if ((excerpt + sentence).length > maxLength) break
            excerpt += sentence
        }
        
        return excerpt.trim() || content.substring(0, maxLength) + '...'
    }

    if (!results || results.total === 0) {
        return (
            <Box sx={{ textAlign: 'center', py: 8 }}>
                <Typography variant="h6" color="text.secondary">
                    No results found for "{searchTerm}"
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Try different keywords or check your spelling
                </Typography>
            </Box>
        )
    }

    return (
        <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
    <Typography variant="body2" color="text.secondary">
        Showing <strong>{results.documents.length}</strong> of <strong>{results.total}</strong> result{results.total !== 1 ? 's' : ''} for "<strong>{searchTerm}</strong>"
    </Typography>
    
    {isNeuralSearch && (
        <Tooltip title="Neural search finds results based on meaning, not just exact keywords">
            <Chip 
                icon={<Psychology />} 
                label="Semantic Matching" 
                size="small" 
                color="primary"
                variant="outlined"
            />
        </Tooltip>
    )}
</Box>
            {isNeuralSearch && (
                <Alert severity="info" sx={{ mb: 3 }} icon={<Info />}>
                    <Typography variant="body2">
                        <strong>Neural Search Active:</strong> Results are ranked by semantic similarity. 
                        Documents may not contain your exact search terms but are conceptually related.
                    </Typography>
                </Alert>
            )}

            {results.documents.map((doc, index) => (
                <Card key={doc.id} sx={{ mb: 3, boxShadow: 2 }}>
                    <CardContent>
                        {/* Document header */}
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                            <DocumentIcon color="primary" sx={{ mr: 1 }} />
                            <Typography variant="h6" component="h3">
                                {renderHighlightedText(doc.title, doc.titleHighlights)}
                            </Typography>
                            <Chip 
                                label={`Score: ${doc.score.toFixed(2)}`} 
                                size="small" 
                                sx={{ ml: 'auto' }}
                                color={isNeuralSearch ? "secondary" : "primary"}
                                variant="outlined"
                            />
                        </Box>

                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            <em>File: {doc.fileName}</em>
                        </Typography>

                        {/* Neural search explanation */}
                        {isNeuralSearch && (
                            <Box sx={{ mb: 2, p: 1, bgcolor: '#e3f2fd', borderRadius: 1 }}>
                                <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <Psychology fontSize="small" color="primary" />
                                    <strong>Why this matched:</strong> Semantically related to "{searchTerm}"
                                    {doc.score > 0.5 && " - High relevance"}
                                    {doc.score <= 0.5 && doc.score > 0.3 && " - Moderate relevance"}
                                    {doc.score <= 0.3 && " - Related concepts"}
                                </Typography>
                            </Box>
                        )}

                        {/* Page results */}
                        {doc.pages && doc.pages.length > 0 && (
                            <Box sx={{ mt: 2 }}>
                                <Divider sx={{ mb: 2 }} />
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                    <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 'bold' }}>
                                        {isNeuralSearch ? 'Semantically Relevant Pages:' : 'Matching Pages:'}
                                    </Typography>
                                    {doc.totalMatchingPages > 0 && (
                                        <Chip 
                                            label={`${doc.totalMatchingPages} pages match`} 
                                            size="small"
                                            color={isNeuralSearch ? 'secondary' : 'primary'}
                                            variant="outlined"
                                        />
                                    )}
                                </Box>
                                
                                <ExpandablePageList
                                    document={doc}
                                    searchTerm={searchTerm}
                                    isNeuralSearch={isNeuralSearch}
                                    initialPages={doc.pages}
                                />
                            </Box>
                        )}
                        {doc.hybridSearch && doc.rrfScore && (
    <Chip
        label={`RRF: ${doc.rrfScore}`}
        size="small"
        color="success"
        variant="outlined"
        sx={{ ml: 1 }}
    />
)}
                    </CardContent>
                </Card>
            ))}
        </Box>
    )
}

export default SearchResults