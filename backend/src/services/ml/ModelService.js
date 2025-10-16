import {buildLogger} from '../../utils/logger.js'
import {AppError} from '../../utils/errors.js'
import {ML_CONSTANTS, TASK_CONSTANTS} from '../../config/constants.js'

const logger = buildLogger(import.meta.url)

/**
 * ModelService - Functional implementation
 * Manage ML models for embeddings and RAG
 */

/**
 * Create model state
 */
export const createModelState = () => {
    return {
        modelId: null
    }
}

/**
 * Initialize the service by checking for existing models
 */
export const initialize = async (client, state) => {
    try {
        logger.info('Initializing ModelService...')

        const existingModels = await listModels(client)
        if (existingModels.length > 0) {
            state.modelId = existingModels[0].model_id
            logger.info({modelId: state.modelId}, 'Using existing model')
            return true
        }

        logger.info('No existing models found')
        return false
    } catch (error) {
        logger.warn({error}, 'Model initialization skipped')
        return false
    }
}

/**
 * Register a local sentence transformer model
 */
export const registerModel = async (client, state) => {
    try {
        logger.info('Registering local sentence transformer model...')

        const response = await client.transport.request({
            method: 'POST',
            path: '/_plugins/_ml/models/_register',
            body: {
                name: ML_CONSTANTS.MODEL_NAME,
                version: ML_CONSTANTS.MODEL_VERSION,
                model_format: ML_CONSTANTS.MODEL_FORMAT,
                model_config: {
                    model_type: ML_CONSTANTS.MODEL_TYPE,
                    embedding_dimension: ML_CONSTANTS.EMBEDDING_DIMENSION,
                    framework_type: ML_CONSTANTS.FRAMEWORK_TYPE,
                    all_config: JSON.stringify({
                        max_seq_length: ML_CONSTANTS.MAX_SEQUENCE_LENGTH
                    })
                }
            }
        })

        const taskId = response.body.task_id
        await waitForTask(client, taskId)

        const taskStatus = await client.transport.request({
            method: 'GET',
            path: `/_plugins/_ml/tasks/${taskId}`
        })

        state.modelId = taskStatus.body.model_id
        logger.info({modelId: state.modelId}, 'Model registered successfully')
        return state.modelId
    } catch (error) {
        logger.error({error}, 'Failed to register model')
        throw new AppError('Failed to register model')
    }
}

/**
 * Deploy the model to a node
 */
export const deployModel = async (client, modelId) => {
    try {
        const response = await client.transport.request({
            method: 'POST',
            path: `/_plugins/_ml/models/${modelId}/_deploy`
        })

        const taskId = response.body.task_id
        await waitForTask(client, taskId)

        logger.info({modelId}, 'Model deployed successfully')
        return true
    } catch (error) {
        logger.error({error}, 'Failed to deploy model')
        throw new AppError('Failed to deploy model')
    }
}

/**
 * Generate embeddings using the deployed model
 */
export const generateEmbedding = async (client, state, text) => {
    if (!state.modelId) {
        throw new AppError('No embedding model available')
    }

    try {
        const response = await client.transport.request({
            method: 'POST',
            path: `/_plugins/_ml/models/${state.modelId}/_predict`,
            body: {
                text_docs: [text],
                return_number: true,
                target_response: ['sentence_embedding']
            }
        })

        return response.body.inference_results?.[0]?.output?.[0]?.data || []
    } catch (error) {
        logger.error({error}, 'Failed to generate embedding')
        throw new AppError('Failed to generate embedding')
    }
}

/**
 * List all registered models
 */
export const listModels = async (client) => {
    try {
        const response = await client.transport.request({
            method: 'GET',
            path: '/_plugins/_ml/models/_search',
            body: {query: {match_all: {}}, size: 10}
        })

        return response.body.hits?.hits?.map(hit => ({
            model_id: hit._id,
            ...hit._source
        })) || []
    } catch (error) {
        return []
    }
}

/**
 * Get model ID
 */
export const getModelId = (state) => {
    return state.modelId
}

/**
 * Set model ID
 */
export const setModelId = (state, modelId) => {
    state.modelId = modelId
    return state
}

/**
 * Wait for a task to complete
 */
const waitForTask = async (client, taskId, maxAttempts = TASK_CONSTANTS.MAX_WAIT_ATTEMPTS) => {
    for (let i = 0; i < maxAttempts; i++) {
        const response = await client.transport.request({
            method: 'GET',
            path: `/_plugins/_ml/tasks/${taskId}`
        })

        const state = response.body.state
        if (state === 'COMPLETED') {
            return response.body
        } else if (state === 'FAILED') {
            throw new Error(`Task failed: ${response.body.error}`)
        }

        if (i % TASK_CONSTANTS.PROGRESS_LOG_INTERVAL === 0) {
            logger.debug(`Task ${taskId} progress: ${state}`)
        }

        await new Promise(resolve => setTimeout(resolve, TASK_CONSTANTS.WAIT_INTERVAL_MS))
    }
    throw new Error('Task timeout')
}