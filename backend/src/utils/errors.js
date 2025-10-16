import {buildLogger} from './logger.js'

const logger = buildLogger(import.meta.url)

export class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message)
        this.statusCode = statusCode
        this.isOperational = true
        Error.captureStackTrace(this, this.constructor)
    }
}

export class ValidationError extends AppError {
    constructor(message) {
        super(message, 400)
    }
}

export class NotFoundError extends AppError {
    constructor(message = 'Resource not found') {
        super(message, 404)
    }
}

export const errorHandler = (error, request, reply) => {
    logger.error({
        error,
        url: request.url,
        method: request.method
    }, 'Request error')

    if (error.validation) {
        return reply.status(400).send({
            error: 'Validation Error',
            message: error.message,
            details: error.validation
        })
    }

    if (error instanceof AppError) {
        return reply.status(error.statusCode).send({
            error: error.message
        })
    }

    // Default error response
    reply.status(500).send({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    })
}