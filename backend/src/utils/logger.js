import pino from 'pino'
import {fileURLToPath} from 'url'

const logger = pino({
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development' ? {
        target: 'pino-pretty',
        options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname'
        }
    } : undefined
})

export const buildLogger = (importMetaUrl) => {
    const filename = fileURLToPath(importMetaUrl)
    return logger.child({module: filename.split('/').pop()})
}

export default logger