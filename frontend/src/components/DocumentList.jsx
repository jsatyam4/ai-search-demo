// frontend/src/components/DocumentList.jsx
import { useState, useEffect } from 'react'
import {
    Box,
    Paper,
    Typography,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
    IconButton,
    CircularProgress,
    Alert,
    Chip
} from '@mui/material'
import { PictureAsPdf, Delete } from '@mui/icons-material'
import { getAllDocuments, deleteDocument } from '../services/api'

const DocumentList = () => {
    const [documents, setDocuments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const fetchDocuments = async () => {
        setLoading(true)
        try {
            const docs = await getAllDocuments()
            setDocuments(docs)
            setError(null)
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchDocuments()
    }, [])

    const handleDelete = async (documentId) => {
        if (!window.confirm('Are you sure you want to delete this document?')) return
        
        try {
            await deleteDocument(documentId)
            setDocuments(docs => docs.filter(d => d.id !== documentId))
        } catch (err) {
            alert('Failed to delete document: ' + err.message)
        }
    }

    if (loading) {
        return <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
        </Box>
    }

    if (error) {
        return <Alert severity="error">Error: {error}</Alert>
    }

    return (
        <Box>
            <Typography variant="h5" gutterBottom>
                All Documents ({documents.length})
            </Typography>
            
            {documents.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <Typography color="text.secondary">
                        No documents uploaded yet
                    </Typography>
                </Paper>
            ) : (
                <Paper>
                    <List>
                        {documents.map((doc) => (
                            <ListItem
                                key={doc.id}
                                secondaryAction={
                                    <IconButton 
                                        edge="end" 
                                        onClick={() => handleDelete(doc.id)}
                                        color="error"
                                    >
                                        <Delete />
                                    </IconButton>
                                }
                            >
                                <ListItemIcon>
                                    <PictureAsPdf color="primary" />
                                </ListItemIcon>
                                <ListItemText
                                    primary={doc.title}
                                    secondary={
                                        <>
                                            {doc.fileName} • {(doc.fileSize / 1024 / 1024).toFixed(2)} MB
                                            {' • '}
                                            {new Date(doc.uploadDate).toLocaleDateString()}
                                        </>
                                    }
                                />
                            </ListItem>
                        ))}
                    </List>
                </Paper>
            )}
        </Box>
    )
}

export default DocumentList