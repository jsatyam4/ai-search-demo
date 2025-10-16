import {z} from 'zod'
import path from 'path'
import fs from 'fs/promises'
import {buildLogger} from '../utils/logger.js'
import {NotFoundError} from '../utils/errors.js'
import OpenSearchService from '../services/opensearch.js'

const logger = buildLogger(import.meta.url)

export default async function documentsRoutes(fastify) {
    const openSearchService = OpenSearchService
    fastify.get('/documents', {
        schema: {
            response: {
                200: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: {type: 'string'},
                            title: {type: 'string'},
                            fileName: {type: 'string'},
                            uploadDate: {type: 'string'},
                            fileSize: {type: 'number'}
                        }
                    }
                }
            }
        }
    }, async (request, reply) => {
        const documents = await openSearchService.getAllDocuments()
        return documents
    })

    fastify.delete('/documents/:id', {
        schema: {
            params: {
                type: 'object',
                properties: {
                    id: {type: 'string'}
                },
                required: ['id']
            }
        }
    }, async (request, reply) => {
        const {id} = request.params

        // Delete from OpenSearch
        await openSearchService.deleteDocument(id)

        // Delete physical file
        const uploadDir = process.env.UPLOAD_DIR || './uploads'
        const filePath = path.join(uploadDir, `${id}.pdf`)

        try {
            await fs.unlink(filePath)
            logger.info({data: {documentId: id, filePath}}, 'Physical file deleted')
        } catch (error) {
            // Log warning but don't fail the request if file doesn't exist
            logger.warn({
                error,
                data: {documentId: id, filePath}
            }, 'Failed to delete physical file (may not exist)')
        }

        logger.info({data: {documentId: id}}, 'Document deleted')

        return {success: true, message: 'Document deleted successfully'}
    })
}