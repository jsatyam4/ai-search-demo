import {buildLogger} from '../../utils/logger.js'

const logger = buildLogger(import.meta.url)

/**
 * ConversationService - Functional implementation
 * Manage conversation memory for RAG
 */

/**
 * Create conversation state
 */
export const createConversationState = () => {
    return {
        conversationId: null
    }
}

/**
 * Get or create a conversation for memory persistence
 */
export const getOrCreateConversation = async (client, state) => {
    try {
        if (state.conversationId) {
            return state.conversationId
        }

        const response = await client.transport.request({
            method: 'PUT',
            path: '/_plugins/_ml/memory/conversation',
            body: {
                name: 'PDF Search Conversation',
                application_type: 'rag'
            }
        })

        state.conversationId = response.body.conversation_id
        logger.info({conversationId: state.conversationId}, 'Conversation created')
        return state.conversationId
    } catch (error) {
        logger.warn({error}, 'Failed to create conversation - feature may not be available')
        return null
    }
}

/**
 * Get current conversation ID
 */
export const getConversationId = (state) => {
    return state.conversationId
}

/**
 * Reset conversation
 */
export const resetConversation = (state) => {
    state.conversationId = null
    return state
}