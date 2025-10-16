import {z} from 'zod'
import {buildLogger} from '../utils/logger.js'
import {ValidationError} from '../utils/errors.js'
import OpenSearchService from '../services/opensearch.js'

const logger = buildLogger(import.meta.url)

const searchSchema = z.object({
    q: z.string().min(1, 'Search query is required'),
    size: z.coerce.number().int().min(1).max(50).optional().default(10),
    from: z.coerce.number().int().min(0).optional().default(0),
    neural: z.coerce.boolean().optional().default(false)
})

const autocompleteSchema = z.object({
    q: z.string().min(1, 'Query is required')
})

export default async function searchRoutes(fastify) {
    const openSearchService = OpenSearchService
    fastify.get('/search', {
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    q: {type: 'string'},
                    size: {type: 'integer', minimum: 1, maximum: 50},
                    from: {type: 'integer', minimum: 0},
                    neural: {type: 'boolean'}
                },
                required: ['q']
            },
            response: {
                200: {
                    type: 'object',
                    properties: {
                        total: {type: 'number'},
                        documents: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    id: {type: 'string'},
                                    title: {type: 'string'},
                                    fileName: {type: 'string'},
                                    score: {type: 'number'},
                                    pages: {type: 'array'}
                                }
                            }
                        }
                    }
                }
            }
        }
    }, async (request, reply) => {
        try {
            const params = searchSchema.parse(request.query)

            logger.info({
                data: {query: params.q, neural: params.neural}
            }, 'Search request received')

            const results = await openSearchService.search(params.q, {
                size: params.size,
                from: params.from,
                neural: params.neural
            })

            return results
        } catch (error) {
            if (error instanceof z.ZodError) {
                throw new ValidationError(error.errors[0].message)
            }
            throw error
        }
    })

    fastify.get('/autocomplete', {
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    q: {type: 'string'}
                },
                required: ['q']
            }
        }
    }, async (request, reply) => {
        try {
            const params = autocompleteSchema.parse(request.query)
            const suggestions = await openSearchService.autocomplete(params.q)
            return {suggestions}
        } catch (error) {
            if (error instanceof z.ZodError) {
                throw new ValidationError(error.errors[0].message)
            }
            throw error
        }
    })
    // Load more pages from a specific document
    fastify.get('/search/document-pages', {
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    documentId: {type: 'string'},
                    q: {type: 'string'},
                    from: {type: 'integer', minimum: 0, default: 0},
                    size: {type: 'integer', minimum: 1, maximum: 50, default: 10},
                    neural: {type: 'boolean', default: false}
                },
                required: ['documentId', 'q']
            }
        }
    }, async (request, reply) => {
        try {
            const {documentId, q, from, size, neural} = request.query

            logger.info({documentId, query: q, from, size, neural}, 'Loading more pages')

            const results = await openSearchService.loadMorePagesFromDocument(documentId, q, {
                from,
                size,
                neural
            })

            return results
        } catch (error) {
            logger.error({error}, 'Failed to load more pages')
            throw error
        }
    })

    // Hybrid search with RRF
    fastify.get('/search/hybrid', {
        schema: {
            querystring: {
                type: 'object',
                properties: {
                    q: {type: 'string'},
                    size: {type: 'integer', minimum: 1, maximum: 50, default: 10},
                    from: {type: 'integer', minimum: 0, default: 0}
                },
                required: ['q']
            }
        }
    }, async (request, reply) => {
        try {
            const {q, size, from} = request.query

            logger.info({query: q, size, from}, 'Hybrid search request')

            const results = await openSearchService.hybridSearchWithRRF(q, {
                size,
                from
            })

            return results
        } catch (error) {
            logger.error({error}, 'Hybrid search failed')
            throw error
        }
    })
}