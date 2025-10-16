import { useState, useRef, useEffect } from 'react'
import parse from 'html-react-parser'
import {
    Box,
    Paper,
    TextField,
    IconButton,
    Typography,
    Chip,
    Alert,
    CircularProgress,
    Avatar,
    Card,
    CardContent,
    Fade,
    useTheme,
    alpha,
    Divider,
    Grid
} from '@mui/material'
import { 
    Send, 
    AutoAwesome, 
    Description, 
    Psychology,
    Person,
    SmartToy,
    Lightbulb
} from '@mui/icons-material'
import { chat } from '../services/api'

const ChatBot = () => {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: "Hello! I'm your AI Document Assistant. I can help you find information, answer questions, and analyze content from your uploaded PDF documents. What would you like to know?",
        }
    ])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const messagesEndRef = useRef(null)
    const theme = useTheme()

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const handleSend = async () => {
        if (!input.trim() || loading) return

        const userMessage = input.trim()
        setInput('')
        setError(null)
        
        const newMessages = [...messages, { role: 'user', content: userMessage }]
        setMessages(newMessages)
        setLoading(true)

        try {
            const response = await chat(userMessage)
            
            setMessages([...newMessages, {
                role: 'assistant',
                content: response.answer,
                sources: response.sources
            }])
        } catch (err) {
            setError(err.message)
            setMessages([...newMessages, {
                role: 'assistant',
                content: `I apologize, but I encountered an error: ${err.message}. Please try again.`
            }])
        } finally {
            setLoading(false)
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    
    const MessageBubble = ({ message, isUser }) => (
        <Fade in={true}>
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: isUser ? 'flex-end' : 'flex-start',
                    mb: 2,
                    alignItems: 'flex-start'
                }}
            >
                {!isUser && (
                    <Avatar 
                        sx={{ 
                            bgcolor: 'primary.main', 
                            mr: 2,
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                        }}
                    >
                        <SmartToy />
                    </Avatar>
                )}
                
                <Box sx={{ maxWidth: '75%' }}>
                    <Paper
                        elevation={2}
                        sx={{
                            p: 3,
                            bgcolor: isUser ? 'primary.main' : 'background.paper',
                            color: isUser ? 'white' : 'text.primary',
                            borderRadius: 3,
                            borderBottomRightRadius: isUser ? 0.5 : 3,
                            borderBottomLeftRadius: isUser ? 3 : 0.5,
                            '& mark': {
                                backgroundColor: isUser ? 'rgba(255, 255, 255, 0.3)' : '#ffeb3b',
                                color: isUser ? 'white' : 'inherit',
                                padding: '2px 4px',
                                borderRadius: '3px',
                                fontWeight: 'bold'
                            }
                        }}
                    >
                        <Typography 
                            variant="body1" 
                            sx={{ 
                                whiteSpace: 'pre-wrap',
                                lineHeight: 1.6
                            }}
                        >
                            {parse(message.content)}
                        </Typography>
    
                    </Paper>
                </Box>
            </Box>
        </Fade>
    )
    
    const suggestions = [
        "What are the main topics in my documents?",
        "Summarize the key findings",
        "Find information about..."
    ]

    return (
        <Grid container spacing={4}>
            <Grid item xs={12} lg={8}>
                <Card elevation={3} sx={{ borderRadius: 3, height: 600, display: 'flex', flexDirection: 'column' }}>
                    {/* Chat Header */}
                    <Box 
                        sx={{ 
                            p: 3, 
                            bgcolor: alpha(theme.palette.primary.main, 0.05),
                            borderBottom: '1px solid',
                            borderColor: 'divider'
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Avatar 
                                sx={{ 
                                    mr: 2,
                                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                                }}
                            >
                                <Psychology />
                            </Avatar>
                            <Box>
                                <Typography variant="h6" fontWeight={700}>
                                    AI Document Assistant
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    Powered by Advanced RAG • Real-time responses
                                </Typography>
                            </Box>
                        </Box>
                    </Box>

                    {/* Messages Area */}
                    <Box 
                        sx={{ 
                            flexGrow: 1, 
                            p: 3, 
                            overflowY: 'auto',
                            bgcolor: alpha(theme.palette.grey[50], 0.3)
                        }}
                    >
                        {messages.map((message, index) => (
                            <MessageBubble
                                key={index}
                                message={message}
                                isUser={message.role === 'user'}
                            />
                        ))}

                        {loading && (
                            <Box sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center' }}>
                                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                                    <SmartToy />
                                </Avatar>
                                <Paper elevation={1} sx={{ p: 2, borderRadius: 3 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                        <CircularProgress size={20} sx={{ mr: 1 }} />
                                        <Typography variant="body2" color="text.secondary">
                                            Analyzing documents...
                                        </Typography>
                                    </Box>
                                </Paper>
                            </Box>
                        )}

                        <div ref={messagesEndRef} />
                    </Box>

                    {/* Input Area */}
                    <Box sx={{ p: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                        {error && (
                            <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                                {error}
                            </Alert>
                        )}

                        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
                            <TextField
                                fullWidth
                                multiline
                                maxRows={4}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Ask me anything about your documents..."
                                disabled={loading}
                                variant="outlined"
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        borderRadius: 3,
                                        bgcolor: 'background.paper'
                                    }
                                }}
                            />
                            <IconButton
                                color="primary"
                                onClick={handleSend}
                                disabled={!input.trim() || loading}
                                sx={{
                                    bgcolor: 'primary.main',
                                    color: 'white',
                                    borderRadius: 2,
                                    width: 48,
                                    height: 48,
                                    '&:hover': {
                                        bgcolor: 'primary.dark'
                                    },
                                    '&.Mui-disabled': {
                                        bgcolor: 'grey.300'
                                    }
                                }}
                            >
                                <Send />
                            </IconButton>
                        </Box>
                    </Box>
                </Card>
            </Grid>

            {/* Suggestions Panel */}
            <Grid item xs={12} lg={4}>
                <Card elevation={3} sx={{ borderRadius: 3, mb: 3 }}>
                    <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                            <Lightbulb sx={{ color: 'warning.main', mr: 1 }} />
                            <Typography variant="h6" fontWeight={600}>
                                Quick Suggestions
                            </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {suggestions.map((suggestion, index) => (
                                <Chip
                                    key={index}
                                    label={suggestion}
                                    variant="outlined"
                                    clickable
                                    onClick={() => setInput(suggestion)}
                                    sx={{ 
                                        justifyContent: 'flex-start',
                                        '&:hover': {
                                            bgcolor: alpha(theme.palette.primary.main, 0.04)
                                        }
                                    }}
                                />
                            ))}
                        </Box>
                    </CardContent>
                </Card>

                <Card elevation={3} sx={{ borderRadius: 3 }}>
                    <CardContent>
                        <Typography variant="h6" gutterBottom fontWeight={600}>
                            Features
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <AutoAwesome sx={{ color: 'primary.main', mr: 1 }} />
                                <Typography variant="body2">AI-Powered Responses</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <Description sx={{ color: 'secondary.main', mr: 1 }} />
                                <Typography variant="body2">Source Citations</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <Psychology sx={{ color: 'success.main', mr: 1 }} />
                                <Typography variant="body2">Context Understanding</Typography>
                            </Box>
                        </Box>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    )
}

export default ChatBot