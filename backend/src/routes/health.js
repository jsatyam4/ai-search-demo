import {buildLogger} from '../utils/logger.js'
import OpenSearchService from '../services/opensearch.js'
import PDFProcessorService from '../services/pdf-processor.js'

const logger = buildLogger(import.meta.url)

export default async function healthRoutes(fastify) {
    const openSearchService = OpenSearchService
    const pdfProcessorService = PDFProcessorService

    fastify.get('/health', async (request, reply) => {
        const health = {
            status: 'ok',
            timestamp: new Date().toISOString(),
            services: {}
        }

        try {
            // Check OpenSearch
            await openSearchService.client.ping()
            health.services.opensearch = 'healthy'
        } catch (error) {
            health.services.opensearch = 'unhealthy'
            health.status = 'degraded'
        }

        try {
            // Check PDF Processor
            const isHealthy = await pdfProcessorService.healthCheck()
            health.services.pdfProcessor = isHealthy ? 'healthy' : 'unhealthy'
            if (!isHealthy) health.status = 'degraded'
        } catch (error) {
            health.services.pdfProcessor = 'unhealthy'
            health.status = 'degraded'
        }

        const statusCode = health.status === 'ok' ? 200 : 503
        return reply.code(statusCode).send(health)
    })
}