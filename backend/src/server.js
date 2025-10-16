import 'dotenv/config'
import {buildLogger} from './utils/logger.js'
import createApp from './app.js'

const logger = buildLogger(import.meta.url)

const start = async () => {
    try {
        const app = await createApp()
        const port = process.env.PORT || 3000

        await app.listen({port, host: '0.0.0.0'})
        logger.info({data: {port}}, `Server running on port ${port}`)
    } catch (error) {
        logger.error(error, 'Error starting server')
        process.exit(1)
    }
}

start()