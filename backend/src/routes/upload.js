import {z} from 'zod'
import path from 'path'
import fs from 'fs/promises'
import {v4 as uuidv4} from 'uuid'
import {buildLogger} from '../utils/logger.js'
import {ValidationError, AppError} from '../utils/errors.js'
import OpenSearchService from '../services/opensearch.js'
import PDFProcessorService from '../services/pdf-processor.js'

const logger = buildLogger(import.meta.url)

const uploadSchema = z.object({
    file: z.object({
        mimetype: z.string().refine(type => type === 'application/pdf', {
            message: 'Only PDF files are allowed'
        })
    })
})

export default async function uploadRoutes(fastify) {
    const openSearchService = OpenSearchService
    const pdfProcessorService = PDFProcessorService
    fastify.addHook('onReady', async () => {
        try {
            await openSearchService.initializeMLCommons()
            logger.info('ML Commons initialized for document upload with embeddings')
        } catch (error) {
            logger.warn('ML Commons initialization skipped - embeddings will not be generated')
        }
    })

    fastify.post('/upload', {
        schema: {
            consumes: ['multipart/form-data'],
            response: {
                200: {
                    type: 'object',
                    properties: {
                        success: {type: 'boolean'},
                        documentId: {type: 'string'},
                        message: {type: 'string'}
                    }
                }
            }
        }
    }, async (request, reply) => {
        try {
            const data = await request.file()

            if (!data) {
                throw new ValidationError('No file provided')
            }

            // Validate file
            uploadSchema.parse({file: data})

            const documentId = uuidv4()
            const fileName = data.filename
            const uploadDir = process.env.UPLOAD_DIR || './uploads'

            // Ensure upload directory exists
            await fs.mkdir(uploadDir, {recursive: true})

            const filePath = path.join(uploadDir, `${documentId}.pdf`)

            // Save file
            const buffer = await data.toBuffer()
            await fs.writeFile(filePath, buffer)

            logger.info({
                data: {documentId, fileName, fileSize: buffer.length}
            }, 'File uploaded successfully')

            // Process PDF asynchronously
            pdfProcessorService.processFile(filePath, fileName, documentId)
                .then(async (processedDocument) => {
                    // Index in OpenSearch
                    await openSearchService.indexDocument({
                        ...processedDocument,
                        fileName,
                        fileSize: buffer.length
                    })

                    logger.info({
                        data: {documentId}
                    }, 'Document processing and indexing completed')
                })
                .catch((error) => {
                    logger.error({
                        error,
                        data: {documentId}
                    }, 'Document processing failed')
                })

            return {
                success: true,
                documentId,
                message: 'File uploaded and processing started'
            }
        } catch (error) {
            if (error instanceof z.ZodError) {
                throw new ValidationError(error.errors[0].message)
            }
            throw error
        }
    })
}