import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import {
    Box,
    Paper,
    Typography,
    Button,
    LinearProgress,
    Alert,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
    IconButton,
    Grid,
    Card,
    CardContent,
    Chip,
    Fade,
    useTheme,
    alpha
} from '@mui/material'
import { 
    CloudUpload, 
    PictureAsPdf, 
    Delete, 
    CheckCircle, 
    Error,
    InsertDriveFile,
    Speed
} from '@mui/icons-material'
import { uploadFile } from '../services/api'

const FileUpload = () => {
    const [files, setFiles] = useState([])
    const [uploading, setUploading] = useState(false)
    const [uploadResults, setUploadResults] = useState([])
    const theme = useTheme()

    const onDrop = useCallback((acceptedFiles) => {
        const newFiles = acceptedFiles.map(file => ({
            file,
            id: Math.random().toString(36).substr(2, 9),
            status: 'ready'
        }))
        setFiles(prev => [...prev, ...newFiles])
    }, [])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf']
        },
        multiple: true
    })

    const removeFile = (fileId) => {
        setFiles(files.filter(f => f.id !== fileId))
    }

    const uploadFiles = async () => {
        if (files.length === 0) return

        setUploading(true)
        const results = []

        for (const fileObj of files) {
            try {
                const result = await uploadFile(fileObj.file)
                results.push({
                    ...fileObj,
                    success: true,
                    result
                })
            } catch (error) {
                results.push({
                    ...fileObj,
                    success: false,
                    error: error.message
                })
            }
        }

        setUploadResults(results)
        setUploading(false)
        setFiles([])
    }

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes'
        const k = 1024
        const sizes = ['Bytes', 'KB', 'MB', 'GB']
        const i = Math.floor(Math.log(bytes) / Math.log(k))
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    return (
        <Box>
            <Grid container spacing={4}>
                {/* Upload Section */}
                <Grid item xs={12} md={8}>
                    <Card 
                        elevation={3}
                        sx={{ 
                            borderRadius: 3,
                            overflow: 'visible',
                            position: 'relative'
                        }}
                    >
                        <CardContent sx={{ p: 4 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                                <CloudUpload sx={{ fontSize: 32, color: 'primary.main', mr: 2 }} />
                                <Box>
                                    <Typography variant="h5" fontWeight={700}>
                                        Document Upload Center
                                    </Typography>
                                    <Typography color="text.secondary">
                                        Upload PDF documents for AI-powered processing
                                    </Typography>
                                </Box>
                            </Box>

                            {/* Drop Zone */}
                            <Paper
                                {...getRootProps()}
                                elevation={0}
                                sx={{
                                    border: '3px dashed',
                                    borderColor: isDragActive ? 'primary.main' : 'grey.300',
                                    borderRadius: 3,
                                    p: 6,
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    bgcolor: isDragActive ? alpha(theme.palette.primary.main, 0.04) : 'grey.50',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        borderColor: 'primary.main',
                                        bgcolor: alpha(theme.palette.primary.main, 0.04),
                                        transform: 'scale(1.02)'
                                    }
                                }}
                            >
                                <input {...getInputProps()} />
                                <CloudUpload sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
                                <Typography variant="h6" gutterBottom>
                                    {isDragActive ? 'Drop files here' : 'Drag & drop PDF files'}
                                </Typography>
                                <Typography color="text.secondary" sx={{ mb: 3 }}>
                                    or click to browse files
                                </Typography>
                                <Button 
                                    variant="contained" 
                                    size="large"
                                    startIcon={<InsertDriveFile />}
                                    sx={{ borderRadius: 2 }}
                                >
                                    Select Files
                                </Button>
                            </Paper>

                            {/* File List */}
                            {files.length > 0 && (
                                <Fade in={true}>
                                    <Box sx={{ mt: 4 }}>
                                        <Typography variant="h6" gutterBottom>
                                            Ready for Upload ({files.length} files)
                                        </Typography>
                                        <List>
                                            {files.map((fileObj) => (
                                                <ListItem 
                                                    key={fileObj.id}
                                                    sx={{ 
                                                        bgcolor: 'background.paper',
                                                        borderRadius: 2,
                                                        mb: 1,
                                                        border: '1px solid',
                                                        borderColor: 'divider'
                                                    }}
                                                >
                                                    <ListItemIcon>
                                                        <PictureAsPdf color="error" />
                                                    </ListItemIcon>
                                                    <ListItemText
                                                        primary={fileObj.file.name}
                                                        secondary={`${formatFileSize(fileObj.file.size)} • PDF Document`}
                                                    />
                                                    <IconButton 
                                                        onClick={() => removeFile(fileObj.id)}
                                                        color="error"
                                                        size="small"
                                                    >
                                                        <Delete />
                                                    </IconButton>
                                                </ListItem>
                                            ))}
                                        </List>

                                        <Button
                                            variant="contained"
                                            size="large"
                                            onClick={uploadFiles}
                                            disabled={uploading}
                                            startIcon={<Speed />}
                                            sx={{ mt: 2, borderRadius: 2 }}
                                            fullWidth
                                        >
                                            {uploading ? 'Processing Documents...' : `Upload ${files.length} Document${files.length > 1 ? 's' : ''}`}
                                        </Button>

                                        {uploading && (
                                            <LinearProgress 
                                                sx={{ mt: 2, borderRadius: 1 }} 
                                                color="primary"
                                            />
                                        )}
                                    </Box>
                                </Fade>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Stats & Results Section */}
                <Grid item xs={12} md={4}>
                    <Card elevation={3} sx={{ borderRadius: 3, mb: 3 }}>
                        <CardContent>
                            <Typography variant="h6" gutterBottom>
                                Upload Statistics
                            </Typography>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                <Typography color="text.secondary">Files Ready:</Typography>
                                <Chip label={files.length} color="primary" size="small" />
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                <Typography color="text.secondary">Total Size:</Typography>
                                <Typography fontWeight={600}>
                                    {formatFileSize(files.reduce((acc, f) => acc + f.file.size, 0))}
                                </Typography>
                            </Box>
                        </CardContent>
                    </Card>

                    {/* Upload Results */}
                    {uploadResults.length > 0 && (
                        <Card elevation={3} sx={{ borderRadius: 3 }}>
                            <CardContent>
                                <Typography variant="h6" gutterBottom>
                                    Upload Results
                                </Typography>
                                {uploadResults.map((result, index) => (
                                    <Alert
                                        key={index}
                                        severity={result.success ? 'success' : 'error'}
                                        icon={result.success ? <CheckCircle /> : <Error />}
                                        sx={{ mb: 1, borderRadius: 2 }}
                                    >
                                        <Typography variant="body2" fontWeight={600}>
                                            {result.file.name}
                                        </Typography>
                                        <Typography variant="caption">
                                            {result.success ? 'Successfully processed' : result.error}
                                        </Typography>
                                    </Alert>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </Grid>
            </Grid>
        </Box>
    )
}

export default FileUpload