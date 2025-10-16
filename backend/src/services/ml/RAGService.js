import {buildLogger} from '../../utils/logger.js'
import {AppError} from '../../utils/errors.js'
import {RAG_CONSTANTS} from '../../config/constants.js'
import * as ModelService from './ModelService.js'
import * as ConversationService from './ConversationService.js'
import * as ContextBuilderService from './ContextBuilderService.js'
import * as SummarizationService from './SummarizationService.js'

const logger = buildLogger(import.meta.url)

/**
 * RAGService - Functional implementation
 * Orchestrate RAG pipeline with all supporting services
 */

/**
 * Create RAG state
 */
export const createRagState = (client) => {
    return {
        client,
        modelState: ModelService.createModelState(),
        conversationState: ConversationService.createConversationState()
    }
}

/**
 * Initialize all services
 */
export const initialize = async (state) => {
    try {
        logger.info('Initializing RAG Service...')

        // Check OpenSearch version
        const info = await state.client.info()
        const version = info.body.version.number
        logger.info({version}, 'OpenSearch version detected')

        // Initialize model service
        await ModelService.initialize(state.client, state.modelState)

        // Try to create conversation for OpenSearch 2.16+
        if (version.startsWith('2.17') || version.startsWith('2.16')) {
            try {
                await ConversationService.getOrCreateConversation(state.client, state.conversationState)
                logger.info('Conversational RAG features available')
            } catch (convError) {
                logger.warn('Conversational features not available')
            }
        }

        logger.info('RAG Service initialized successfully')
        return true
    } catch (error) {
        logger.warn({error}, 'RAG initialization skipped - using basic summarization')
        return false
    }
}

/**
 * Enhanced RAG query execution
 */
export const executeRagQuery = async (state, query, indexName) => {
    try {
        logger.info({query}, 'Starting enhanced RAG query execution')

        // Step 1: Enhanced search for comprehensive source discovery
        const searchResponse = await performSearch(state.client, query, indexName, state.modelState)
        const hits = searchResponse.body.hits.hits

        if (hits.length === 0) {
            return {
                answer: "I couldn't find any relevant information in your documents for this query. Please try rephrasing your question or check if you have uploaded documents related to this topic.",
                sources: [],
                context: '',
                ragEnabled: false,
                conversationId: ConversationService.getConversationId(state.conversationState)
            }
        }

        // Step 2: Enhanced context building
        const context = ContextBuilderService.buildContextFromResults(hits)
        const sources = ContextBuilderService.formatSources(hits)

        // Step 3: Try enhanced RAG with better prompting
        let answer
        let ragEnabled = false

        const modelId = ModelService.getModelId(state.modelState)
        if (modelId) {
            try {
                answer = await executeEnhancedRAG(state, query, context, modelId, sources)
                ragEnabled = true
                logger.info('Using enhanced OpenSearch RAG API')
            } catch (ragError) {
                logger.warn({error: ragError.message}, 'Enhanced RAG API failed, using extractive summary')
            }
        }

        // Step 4: Enhanced fallback summarization
        if (!answer) {
            answer = SummarizationService.generateAdvancedSummary(query, hits)
        }

        // Step 5: Post-process and enrich answer
        const enrichedAnswer = enrichAnswer(answer, sources, context)

        return {
            answer: enrichedAnswer,
            sources,
            context,
            ragEnabled,
            conversationId: ConversationService.getConversationId(state.conversationState),
            metadata: {
                documentsSearched: hits.length,
                relevantSources: sources.length,
                searchQuality: calculateSearchQuality(hits)
            }
        }
    } catch (error) {
        logger.error({error, query}, 'Enhanced RAG query failed')
        throw new AppError('RAG query failed')
    }
}

/**
 * Enhanced RAG execution with better prompting
 */
const executeEnhancedRAG = async (state, query, context, modelId, sources) => {
    const conversationId = await ConversationService.getOrCreateConversation(
        state.client,
        state.conversationState
    )

    if (!conversationId) {
        return null
    }

    // Enhanced system prompt
    const enhancedSystemPrompt = `You are an intelligent document assistant with access to PDF documents. Your task is to provide comprehensive, accurate answers based on the provided context.

GUIDELINES:
1. Answer based ONLY on the provided context from the documents
2. If information is not in the context, clearly state "This information is not available in the provided documents"
3. Include specific page references when mentioning information
4. Provide direct quotes when relevant, using quotation marks
5. If multiple sources discuss the topic, synthesize the information coherently
6. Use clear, professional language
7. Structure longer answers with bullet points or numbered lists when appropriate
8. If the query has multiple parts, address each part systematically

CONTEXT FROM DOCUMENTS:
${context}

SOURCES AVAILABLE:
${sources.map(s => `- ${s.title} (${s.pageCount} relevant pages)`).join('\n')}

Please provide a comprehensive answer to the user's question.`

    const ragResponse = await state.client.transport.request({
        method: 'POST',
        path: '/_plugins/_ml/_execute',
        body: {
            algorithm: 'RAG',
            parameters: {
                model_id: modelId,
                conversation_id: conversationId,
                question: query,
                context: context,
                system_prompt: enhancedSystemPrompt,
                inference_parameters: {
                    max_tokens: 800, // Increased for more comprehensive answers
                    temperature: 0.3, // Lower for more focused answers
                    top_p: 0.9,
                    top_k: 40
                }
            }
        }
    })

    return ragResponse.body.output?.answer
}

/**
 * Enrich the answer with additional context and formatting
 */
const enrichAnswer = (answer, sources, context) => {
    if (!answer) return answer

    // Add source count information
    const sourceInfo = `\n\n📚 **Sources Referenced**: ${sources.length} document(s) with ${sources.reduce((sum, s) => sum + s.pageCount, 0)} relevant pages`
    
    // Add confidence indicator based on source quality
    const avgScore = sources.reduce((sum, s) => sum + s.score, 0) / sources.length
    let confidenceLevel = 'moderate'
    if (avgScore > 10) confidenceLevel = 'high'
    else if (avgScore < 3) confidenceLevel = 'low'
    
    const confidenceInfo = `\n🎯 **Confidence Level**: ${confidenceLevel.charAt(0).toUpperCase() + confidenceLevel.slice(1)} (based on source relevance)`

    return answer + sourceInfo + confidenceInfo
}

/**
 * Calculate search quality metrics
 */
const calculateSearchQuality = (hits) => {
    if (hits.length === 0) return 'poor'
    
    const avgScore = hits.reduce((sum, hit) => sum + hit._score, 0) / hits.length
    const hasHighScore = hits.some(hit => hit._score > 10)
    
    if (hasHighScore && avgScore > 5) return 'excellent'
    if (avgScore > 3) return 'good'
    if (avgScore > 1) return 'fair'
    return 'poor'
}
/**
 * Get model state (for external use)
 */
export const getModelState = (state) => {
    return state.modelState
}

// Enhanced performSearch function in backend/src/services/ml/RAGService.js

const performSearch = async (client, query, indexName, modelState) => {
    const modelId = ModelService.getModelId(modelState)
    
    // Build comprehensive search strategy
    const searchQueries = []
    
    // 1. Keyword search with higher recall
    searchQueries.push({
        bool: {
            should: [
                {
                    match: {
                        title: {
                            query: query,
                            boost: 3,
                            fuzziness: 'AUTO'  // Add fuzzy matching
                        }
                    }
                },
                {
                    has_child: {
                        type: 'page',
                        query: {
                            bool: {
                                should: [
                                    {
                                        match: {
                                            content: {
                                                query: query,
                                                fuzziness: 'AUTO'
                                            }
                                        }
                                    },
                                    {
                                        match_phrase: {
                                            content: {
                                                query: query,
                                                boost: 2
                                            }
                                        }
                                    },
                                    {
                                        match_phrase_prefix: {
                                            content: {
                                                query: query,
                                                boost: 1.5
                                            }
                                        }
                                    }
                                ]
                            }
                        },
                        inner_hits: {
                            size: 8,  // Increased from 5
                            _source: ['content', 'page_number'],
                            highlight: {
                                fields: {
                                    content: {
                                        fragment_size: 500,
                                        number_of_fragments: 8,  // More fragments
                                        pre_tags: ['<mark>'],
                                        post_tags: ['</mark>']
                                    }
                                }
                            }
                        },
                        score_mode: 'max'
                    }
                }
            ]
        }
    })

    // 2. Neural search if model available
    if (modelId) {
        searchQueries.push({
            bool: {
                should: [
                    {
                        match: {
                            title: {
                                query: query,
                                boost: 2
                            }
                        }
                    },
                    {
                        has_child: {
                            type: 'page',
                            query: {
                                neural: {
                                    content_embedding: {
                                        query_text: query,
                                        model_id: modelId,
                                        k: 50  // Increased from default
                                    }
                                }
                            },
                            inner_hits: {
                                size: 8,
                                _source: ['content', 'page_number'],
                                highlight: {
                                    fields: {
                                        content: {
                                            fragment_size: 500,
                                            number_of_fragments: 8,
                                            type: 'plain'
                                        }
                                    }
                                }
                            },
                            score_mode: 'max'
                        }
                    }
                ]
            }
        })
    }

    // Execute searches in parallel for comprehensive results
    const searchPromises = searchQueries.map(query => 
        client.search({
            index: indexName,
            body: {
                size: 15,  // Increased from 10
                query: query,
                sort: ['_score']
            }
        })
    )

    const searchResults = await Promise.all(searchPromises)
    
    // Merge and deduplicate results using RRF (Reciprocal Rank Fusion)
    const mergedResults = mergeSearchResults(searchResults)
    
    return mergedResults
}

// Helper function to merge search results
const mergeSearchResults = (searchResults) => {
    const docScores = new Map()
    const docData = new Map()
    const k = 60 // RRF constant

    searchResults.forEach((result, searchIndex) => {
        result.body.hits.hits.forEach((hit, rank) => {
            const docId = hit._source.document_id
            const rrfScore = 1 / (k + rank + 1)
            
            // Boost neural search results slightly
            const boost = searchIndex === 1 ? 1.1 : 1.0
            
            docScores.set(docId, (docScores.get(docId) || 0) + (rrfScore * boost))
            
            if (!docData.has(docId) || hit._score > docData.get(docId)._score) {
                docData.set(docId, hit)
            }
        })
    })

    // Sort by combined score
    const sortedDocs = Array.from(docScores.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([docId]) => docData.get(docId))

    return {
        body: {
            hits: {
                hits: sortedDocs,
                total: { value: sortedDocs.length }
            }
        }
    }
}

/**
 * Execute native OpenSearch RAG
 */
const executeNativeRAG = async (state, query, context, modelId) => {
    const conversationId = await ConversationService.getOrCreateConversation(
        state.client,
        state.conversationState
    )

    if (!conversationId) {
        return null
    }

    const ragResponse = await state.client.transport.request({
        method: 'POST',
        path: '/_plugins/_ml/_execute',
        body: {
            algorithm: 'RAG',
            parameters: {
                model_id: modelId,
                conversation_id: conversationId,
                question: query,
                context: context,
                system_prompt: RAG_CONSTANTS.SYSTEM_PROMPT,
                inference_parameters: {
                    max_tokens: RAG_CONSTANTS.MAX_TOKENS,
                    temperature: RAG_CONSTANTS.TEMPERATURE,
                    top_p: RAG_CONSTANTS.TOP_P
                }
            }
        }
    })

    return ragResponse.body.output?.answer
}