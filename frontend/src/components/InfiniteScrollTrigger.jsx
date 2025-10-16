import { useEffect, useRef } from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'

const InfiniteScrollTrigger = ({ onLoadMore, loading, hasMore }) => {
    const observerTarget = useRef(null)

    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasMore && !loading) {
                    onLoadMore()
                }
            },
            { threshold: 0.1 }
        )

        const currentTarget = observerTarget.current
        if (currentTarget) {
            observer.observe(currentTarget)
        }

        return () => {
            if (currentTarget) {
                observer.unobserve(currentTarget)
            }
        }
    }, [onLoadMore, hasMore, loading])

    if (!hasMore) {
        return (
            <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body2" color="text.secondary">
                    No more results
                </Typography>
            </Box>
        )
    }

    return (
        <Box 
            ref={observerTarget}
            sx={{ 
                textAlign: 'center', 
                py: 4,
                minHeight: '100px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}
        >
            {loading && (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <CircularProgress size={30} />
                    <Typography variant="body2" color="text.secondary">
                        Loading more results...
                    </Typography>
                </Box>
            )}
        </Box>
    )
}

export default InfiniteScrollTrigger