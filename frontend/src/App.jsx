import { useState } from 'react'
import { 
    Container, 
    Box, 
    Typography, 
    Tabs, 
    Tab, 
    AppBar,
    Toolbar,
    Paper,
    Chip,
    Avatar,
    useTheme,
    alpha
} from '@mui/material'
import { 
    CloudUpload, 
    Search, 
    Psychology, 
    FolderOpen,
    AutoAwesome,
    Description
} from '@mui/icons-material'
import FileUpload from './components/FileUpload'
import SearchInterface from './components/SearchInterface'
import DocumentList from './components/DocumentList'
import ChatBot from './components/ChatBot'

const TabPanel = ({ children, value, index, ...other }) => (
    <div
        role="tabpanel"
        hidden={value !== index}
        id={`tabpanel-${index}`}
        aria-labelledby={`tab-${index}`}
        {...other}
    >
        {value === index && (
            <Box sx={{ py: 3 }}>
                {children}
            </Box>
        )}
    </div>
)

const App = () => {
    const [activeTab, setActiveTab] = useState(0)
    const theme = useTheme()

    const handleTabChange = (event, newValue) => {
        setActiveTab(newValue)
    }

    const tabs = [
        { label: 'Upload Documents', icon: <CloudUpload />, color: '#1976d2' },
        { label: 'Smart Search', icon: <Search />, color: '#2e7d32' },
        { label: 'AI Assistant', icon: <Psychology />, color: '#7b1fa2' },
        { label: 'Document Library', icon: <FolderOpen />, color: '#d32f2f' }
    ]

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
            {/* Professional Header */}
            <AppBar 
                position="static" 
                elevation={0}
                sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                }}
            >
                <Toolbar sx={{ py: 2 }}>
                    <Avatar sx={{ mr: 2, bgcolor: 'white', color: 'primary.main' }}>
                        <Description />
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h5" component="h1" sx={{ fontWeight: 700, color: 'white' }}>
                            AI Document Intelligence Platform
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', mt: 0.5 }}>
                            Advanced PDF Processing with Neural Search & AI Chat
                        </Typography>
                    </Box>
                    <Chip 
                        label="Demo Version" 
                        size="small" 
                        sx={{ 
                            bgcolor: alpha('#fff', 0.2), 
                            color: 'white',
                            fontWeight: 600
                        }}
                    />
                </Toolbar>
            </AppBar>

            <Container maxWidth="xl" sx={{ py: 4 }}>
                {/* Professional Tab Navigation */}
                <Paper 
                    elevation={3}
                    sx={{ 
                        mb: 4, 
                        borderRadius: 3,
                        overflow: 'hidden',
                        bgcolor: 'white'
                    }}
                >
                    <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                        <Tabs 
                            value={activeTab} 
                            onChange={handleTabChange}
                            variant="fullWidth"
                            sx={{
                                '& .MuiTab-root': {
                                    minHeight: 80,
                                    textTransform: 'none',
                                    fontWeight: 600,
                                    fontSize: '1rem',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        bgcolor: alpha('#667eea', 0.04),
                                        transform: 'translateY(-2px)'
                                    }
                                },
                                '& .Mui-selected': {
                                    bgcolor: alpha('#667eea', 0.08),
                                }
                            }}
                        >
                            {tabs.map((tab, index) => (
                                <Tab
                                    key={index}
                                    icon={
                                        <Avatar 
                                            sx={{ 
                                                bgcolor: activeTab === index ? tab.color : 'grey.200',
                                                color: activeTab === index ? 'white' : 'grey.600',
                                                mb: 1,
                                                transition: 'all 0.3s ease'
                                            }}
                                        >
                                            {tab.icon}
                                        </Avatar>
                                    }
                                    label={tab.label}
                                    iconPosition="top"
                                />
                            ))}
                        </Tabs>
                    </Box>

                    {/* Tab Panels */}
                    <TabPanel value={activeTab} index={0}>
                        <FileUpload />
                    </TabPanel>

                    <TabPanel value={activeTab} index={1}>
                        <SearchInterface />
                    </TabPanel>

                    <TabPanel value={activeTab} index={2}>
                        <ChatBot />
                    </TabPanel>

                    <TabPanel value={activeTab} index={3}>
                        <DocumentList />
                    </TabPanel>
                </Paper>

                {/* Professional Footer */}
                <Paper 
                    elevation={1} 
                    sx={{ 
                        p: 3, 
                        mt: 6, 
                        borderRadius: 2, 
                        textAlign: 'center',
                        bgcolor: alpha('#667eea', 0.05)
                    }}
                >
                    <Typography variant="body2" color="text.secondary">
                        Powered by OpenSearch 2.17 with ML Commons • Advanced RAG Architecture • No External APIs
                    </Typography>
                </Paper>
            </Container>
        </Box>
    )
}

export default App