import fastify from 'fastify'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import staticFiles from '@fastify/static'
import path from 'path'
import {fileURLToPath} from 'url'
import {buildLogger} from './utils/logger.js'
import uploadRoutes from './routes/upload.js'
import searchRoutes from './routes/search.js'
import documentsRoutes from './routes/documents.js'
import healthRoutes from './routes/health.js'
import {errorHandler} from './utils/errors.js'
import chatRoutes from './routes/chat.js'


const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const logger = buildLogger(import.meta.url)

const createApp = async () => {
    const app = fastify({
        logger: {
            level: process.env.LOG_LEVEL || 'info'
        }
    })

    // CORS
    await app.register(cors, {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true
    })

    // Multipart support for file uploads
    await app.register(multipart, {
        limits: {
            fileSize: 50 * 1024 * 1024 // 50MB
        }
    })

    // Static files (for uploaded PDFs)
    await app.register(staticFiles, {
        root: path.join(__dirname, '../uploads'),
        prefix: '/uploads/'
    })

    // Error handler
    app.setErrorHandler(errorHandler)

    // Routes
    await app.register(uploadRoutes, {prefix: '/api'})
    await app.register(searchRoutes, {prefix: '/api'})
    await app.register(documentsRoutes, {prefix: '/api'})
    await app.register(healthRoutes, {prefix: '/api'})
    await app.register(chatRoutes, {prefix: '/api'})


    logger.info('Application configured successfully')
    return app
}

export default createApp