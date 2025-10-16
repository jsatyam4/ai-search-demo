import axios from 'axios'
import FormData from 'form-data'
import fs from 'fs'
import {buildLogger} from '../utils/logger.js'
import {AppError} from '../utils/errors.js'

const logger = buildLogger(import.meta.url)

/**
 * PDFProcessorService - Functional implementation
 * Process PDF files using external Python service
 */

/**
 * Create PDF processor state
 */
export const createPDFProcessorState = () => {
    return {
        baseURL: process.env.PDF_PROCESSOR_URL || 'http://localhost:8001'
    }
}

/**
 * Process a PDF file
 */
export const processFile = async (state, filePath, fileName, documentId) => {
    try {
        const form = new FormData()
        form.append('file', fs.createReadStream(filePath))
        form.append('document_id', documentId)
        form.append('title', fileName.replace('.pdf', ''))

        const response = await axios.post(`${state.baseURL}/process`, form, {
            headers: {
                ...form.getHeaders()
            },
            timeout: 300000 // 5 minutes
        })

        logger.info({
            data: {documentId, fileName}
        }, 'PDF processing completed successfully')

        return response.data
    } catch (error) {
        logger.error({
            error,
            data: {documentId, fileName}
        }, 'PDF processing failed')

        if (error.response) {
            throw new AppError(`PDF processing failed: ${error.response.data.detail || error.response.statusText}`)
        }
        throw new AppError('PDF processing service unavailable')
    }
}

/**
 * Health check
 */
export const healthCheck = async (state) => {
    try {
        const response = await axios.get(`${state.baseURL}/health`, {
            timeout: 5000
        })
        return response.status === 200
    } catch (error) {
        logger.warn('PDF processor health check failed')
        return false
    }
}

// Create singleton instance
const processorState = createPDFProcessorState()

// Export class-like interface for backward compatibility
export default {
    processFile: (filePath, fileName, documentId) =>
        processFile(processorState, filePath, fileName, documentId),
    healthCheck: () =>
        healthCheck(processorState)
}