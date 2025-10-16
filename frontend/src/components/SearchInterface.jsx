// Enhanced SearchInterface.jsx with Infinite Scroll
import { useState } from 'react'
import {
    Box,
    TextField,
    Button,
    Checkbox,
    FormControlLabel,
    Typography,
    Paper,
    CircularProgress,
    Alert,
    Autocomplete,
    Chip,
    Switch,
    Grid,
    Divider,
    ToggleButtonGroup,
    ToggleButton
} from '@mui/material'
import { Search as SearchIcon, Psychology, TextFields, Search, AutoAwesome } from '@mui/icons-material'
import { useInfiniteSearch } from '../hooks/useInfiniteSearch'
import { useAutocomplete } from '../hooks/useAutocomplete'
import SearchResults from './SearchResults'
import InfiniteScrollTrigger from './InfiniteScrollTrigger'

const SearchInterface = () => {
    const [searchTerm, setSearchTerm] = useState('')
    const [useNeuralSearch, setUseNeuralSearch] = useState(false)
    const [compareMode, setCompareMode] = useState(false)

    const {
        results: resultsKeyword,
        loading: loadingKeyword,
        loadingMore: loadingMoreKeyword,
        error: errorKeyword,
        hasMore: hasMoreKeyword,
        search: searchKeyword,
        loadMore: loadMoreKeyword
    } = useInfiniteSearch()

    const {
        results: resultsNeural,
        loading: loadingNeural,
        loadingMore: loadingMoreNeural,
        error: errorNeural,
        hasMore: hasMoreNeural,
        search: searchNeural,
        loadMore: loadMoreNeural
    } = useInfiniteSearch()

    const {
        suggestions,
        loading: autocompleteLoading
    } = useAutocomplete(searchTerm)
    const [searchMode, setSearchMode] = useState('keyword') // 'keyword', 'neural', or 'hybrid'
    
    // For hybrid search, we need a separate state since useInfiniteSearch doesn't support it yet
    const [hybridResults, setHybridResults] = useState(null)
    const [hybridLoading, setHybridLoading] = useState(false)
    const [hybridError, setHybridError] = useState(null)

    const handleSearch = async () => {
        if (!searchTerm.trim()) return

        if (compareMode) {
            // Compare all three modes - run all searches in parallel
            setHybridLoading(true)
            setHybridError(null)
            
            try {
                // Run all three searches in parallel
                const { hybridSearch } = await import('../services/api')
                const [keywordRes, neuralRes, hybridRes] = await Promise.allSettled([
                    searchKeyword(searchTerm, { neural: false }),
                    searchNeural(searchTerm, { neural: true }),
                    hybridSearch(searchTerm, { size: 20, from: 0 })
                ])

                // Handle hybrid result
                if (hybridRes.status === 'fulfilled') {
                    setHybridResults(hybridRes.value)
                } else {
                    setHybridError(hybridRes.reason?.message || 'Hybrid search failed')
                }
            } catch (err) {
                setHybridError(err.message || 'Comparison search failed')
            } finally {
                setHybridLoading(false)
            }
        } else if (searchMode === 'hybrid') {
            // Single hybrid search
            setHybridLoading(true)
            setHybridError(null)
            try {
                const { hybridSearch } = await import('../services/api')
                const results = await hybridSearch(searchTerm, {
                    size: 20,
                    from: 0
                })
                setHybridResults(results)
            } catch (err) {
                setHybridError(err.message || 'Hybrid search failed')
            } finally {
                setHybridLoading(false)
            }
        } else if (searchMode === 'neural') {
            // Use neural search from infinite scroll hook
            await searchNeural(searchTerm, { neural: true })
            setUseNeuralSearch(true)
        } else {
            // Use keyword search from infinite scroll hook
            await searchKeyword(searchTerm, { neural: false })
            setUseNeuralSearch(false)
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleSearch()
        }
    }

 // Update the loading, error, and results variables
const loading = searchMode === 'hybrid' 
? hybridLoading 
: (compareMode ? (loadingKeyword || loadingNeural) : (useNeuralSearch ? loadingNeural : loadingKeyword))

const error = searchMode === 'hybrid'
? hybridError
: (compareMode ? (errorKeyword || errorNeural) : (useNeuralSearch ? errorNeural : errorKeyword))

const results = searchMode === 'hybrid'
? hybridResults
: (compareMode ? null : (useNeuralSearch ? resultsNeural : resultsKeyword))

    return (
        <Box>
            <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h5" gutterBottom>
                    Search PDFs
                </Typography>

                <Box sx={{ mb: 2 }}>
                    <Autocomplete
                        freeSolo
                        options={suggestions.map(s => s.title)}
                        loading={autocompleteLoading}
                        onInputChange={(event, newValue) => {
                            setSearchTerm(newValue)
                        }}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                fullWidth
                                variant="outlined"
                                placeholder="Search in PDFs..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyPress={handleKeyPress}
                                disabled={loading}
                                InputProps={{
                                    ...params.InputProps,
                                    endAdornment: (
                                        <>
                                            {autocompleteLoading ? <CircularProgress size={20} /> : null}
                                            {params.InputProps.endAdornment}
                                        </>
                                    )
                                }}
                            />
                        )}
                    />
                </Box>

                <Box sx={{ mb: 2, display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                        Search Mode:
                    </Typography>
                    <ToggleButtonGroup
                        value={searchMode}
                        exclusive
                        onChange={(e, newMode) => newMode && setSearchMode(newMode)}
                        size="small"
                        disabled={compareMode}
                    >
                        <ToggleButton value="keyword">
                            <Search fontSize="small" sx={{ mr: 0.5 }} />
                            Keyword
                        </ToggleButton>
                        <ToggleButton value="neural">
                            <Psychology fontSize="small" sx={{ mr: 0.5 }} />
                            Neural
                        </ToggleButton>
                        <ToggleButton value="hybrid">
                            <AutoAwesome fontSize="small" sx={{ mr: 0.5 }} />
                            Hybrid (RRF)
                        </ToggleButton>
                    </ToggleButtonGroup>
                    {compareMode && (
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                            (All modes will be compared)
                        </Typography>
                    )}
                </Box>

                <Box sx={{ mb: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={compareMode}
                                onChange={(e) => setCompareMode(e.target.checked)}
                                color="secondary"
                            />
                        }
                        label={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <span>Compare All 3 Modes</span>
                            </Box>
                        }
                    />

                    {compareMode && (
                        <Chip
                            icon={<AutoAwesome />}
                            label="Comparison Mode Active"
                            color="secondary"
                            size="small"
                        />
                    )}

                    {!compareMode && searchMode === 'neural' && (
                        <Chip
                            icon={<Psychology />}
                            label="Neural Search"
                            color="primary"
                            size="small"
                        />
                    )}

                    {!compareMode && searchMode === 'keyword' && (
                        <Chip
                            icon={<Search />}
                            label="Keyword Search"
                            color="default"
                            size="small"
                        />
                    )}

                    {!compareMode && searchMode === 'hybrid' && (
                        <Chip
                            icon={<AutoAwesome />}
                            label="Hybrid RRF"
                            color="success"
                            size="small"
                        />
                    )}
                </Box>

                <Button
                    variant="contained"
                    onClick={handleSearch}
                    disabled={loading || !searchTerm.trim()}
                    startIcon={loading ? <CircularProgress size={20} /> : <SearchIcon />}
                    fullWidth
                    color={compareMode ? 'secondary' : 'primary'}
                >
                    {compareMode ? 'Compare All 3 Search Modes' : 'Search'}
                </Button>
                
                {compareMode && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block', textAlign: 'center' }}>
                        This will run Keyword, Neural, and Hybrid searches simultaneously
                    </Typography>
                )}
            </Paper>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    Error: {error.message}
                </Alert>
            )}

            {compareMode ? (
                <Grid container spacing={2}>
                    {/* Keyword Search Results */}
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 2, mb: 2, bgcolor: '#f5f5f5', height: '100%' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                <Search />
                                <Typography variant="h6">
                                    Keyword
                                </Typography>
                                <Chip label={`${resultsKeyword?.total || 0}`} size="small" />
                            </Box>
                            <Divider sx={{ mb: 2 }} />
                            {loadingKeyword && !resultsKeyword ? (
                                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                                    <CircularProgress />
                                </Box>
                            ) : resultsKeyword ? (
                                <>
                                    <SearchResults
                                        results={resultsKeyword}
                                        searchTerm={searchTerm}
                                        isNeuralSearch={false}
                                    />
                                    <InfiniteScrollTrigger
                                        onLoadMore={loadMoreKeyword}
                                        loading={loadingMoreKeyword}
                                        hasMore={hasMoreKeyword}
                                    />
                                </>
                            ) : null}
                        </Paper>
                    </Grid>

                    {/* Neural Search Results */}
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 2, mb: 2, bgcolor: '#e3f2fd', height: '100%' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                <Psychology />
                                <Typography variant="h6">
                                    Neural
                                </Typography>
                                <Chip label={`${resultsNeural?.total || 0}`} size="small" color="primary" />
                            </Box>
                            <Divider sx={{ mb: 2 }} />
                            {loadingNeural && !resultsNeural ? (
                                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                                    <CircularProgress />
                                </Box>
                            ) : resultsNeural ? (
                                <>
                                    <SearchResults
                                        results={resultsNeural}
                                        searchTerm={searchTerm}
                                        isNeuralSearch={true}
                                    />
                                    <InfiniteScrollTrigger
                                        onLoadMore={loadMoreNeural}
                                        loading={loadingMoreNeural}
                                        hasMore={hasMoreNeural}
                                    />
                                </>
                            ) : null}
                        </Paper>
                    </Grid>

                    {/* Hybrid RRF Search Results */}
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 2, mb: 2, bgcolor: '#e8f5e9', height: '100%' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                <AutoAwesome />
                                <Typography variant="h6">
                                    Hybrid RRF
                                </Typography>
                                <Chip 
                                    label={`${hybridResults?.total || 0}`} 
                                    size="small" 
                                    color="success" 
                                />
                            </Box>
                            <Divider sx={{ mb: 2 }} />
                            {hybridLoading && !hybridResults ? (
                                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                                    <CircularProgress />
                                </Box>
                            ) : hybridError ? (
                                <Alert severity="error">{hybridError}</Alert>
                            ) : hybridResults ? (
                                <SearchResults
                                    results={hybridResults}
                                    searchTerm={searchTerm}
                                    isNeuralSearch={false}
                                />
                            ) : null}
                        </Paper>
                    </Grid>
                </Grid>
            ) : (
                <>
                    {results && (
                        <>
                            <SearchResults
                                results={results}
                                searchTerm={searchTerm}
                                isNeuralSearch={useNeuralSearch}
                            />
                            <InfiniteScrollTrigger
                                onLoadMore={useNeuralSearch ? loadMoreNeural : loadMoreKeyword}
                                loading={useNeuralSearch ? loadingMoreNeural : loadingMoreKeyword}
                                hasMore={useNeuralSearch ? hasMoreNeural : hasMoreKeyword}
                            />
                        </>
                    )}
                </>
            )}
        </Box>
    )
}

export default SearchInterface