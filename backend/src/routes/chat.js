import {z} from 'zod'
import {buildLogger} from '../utils/logger.js'
import {ValidationError} from '../utils/errors.js'
import OpenSearchService from '../services/opensearch.js'

const logger = buildLogger(import.meta.url)

const chatSchema = z.object({
    message: z.string().min(1, 'Message is required')
})

export default async function chatRoutes(fastify) {
    const openSearchService = OpenSearchService
    // Initialize ML Commons on startup
    fastify.addHook('onReady', async () => {
        try {
            await openSearchService.initializeMLCommons()
            logger.info('ML Commons initialized for conversational search')
        } catch (error) {
            logger.warn('ML Commons initialization skipped')
        }
    })

// Enhanced chat route with better error handling and response formatting
fastify.post('/chat', {
    schema: {
        body: {
            type: 'object',
            properties: {
                message: {type: 'string'},
                includeContext: {type: 'boolean', default: false}, // Option to include context
                maxSources: {type: 'number', default: 5, minimum: 1, maximum: 20}
            },
            required: ['message']
        },
        response: {
            200: {
                type: 'object',
                properties: {
                    answer: {type: 'string'},
                    sources: {type: 'array'},
                    context: {type: 'string'},
                    ragEnabled: {type: 'boolean'},
                    conversationId: {type: 'string'},
                    metadata: {type: 'object'},
                    processingTime: {type: 'number'}
                }
            }
        }
    }
}, async (request, reply) => {
    const startTime = Date.now()
    
    try {
        const params = chatSchema.parse(request.body)

        logger.info({
            data: {
                message: params.message,
                messageLength: params.message.length,
                includeContext: params.includeContext
            }
        }, 'Enhanced chat request received')

        // Validate message quality
        if (params.message.length < 3) {
            return {
                answer: "Please provide a more detailed question to help me find relevant information in your documents.",
                sources: [],
                context: '',
                ragEnabled: false,
                processingTime: Date.now() - startTime
            }
        }

        const result = await openSearchService.conversationalSearch(params.message)

        // Filter sources if requested
        if (params.maxSources && result.sources) {
            result.sources = result.sources.slice(0, params.maxSources)
        }

        // Optionally exclude context from response to reduce payload
        if (!params.includeContext) {
            delete result.context
        }

        result.processingTime = Date.now() - startTime

        logger.info({
            data: {
                ragEnabled: result.ragEnabled,
                sourceCount: result.sources?.length || 0,
                processingTime: result.processingTime,
                answerLength: result.answer?.length || 0
            }
        }, 'Enhanced chat response generated')

        return result
    } catch (error) {
        const processingTime = Date.now() - startTime
        
        logger.error({
            error,
            data: {processingTime}
        }, 'Enhanced chat request failed')

        if (error instanceof z.ZodError) {
            throw new ValidationError(error.errors[0].message)
        }
        throw error
    }
})
}