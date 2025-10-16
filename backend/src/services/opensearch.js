import {Client} from '@opensearch-project/opensearch'
import {buildLogger} from '../utils/logger.js'
import {AppError} from '../utils/errors.js'
import {SEARCH_CONSTANTS, INDEX_CONSTANTS} from '../config/constants.js'
import * as RAGService from './ml/RAGService.js'
import * as ModelService from './ml/ModelService.js'
import * as QueryBuilder from './search/SearchQueryBuilder.js'

const logger = buildLogger(import.meta.url)

/**
 * OpenSearchService - Functional implementation
 * Manage OpenSearch operations following functional programming principles
 */

/**
 * Create OpenSearch service state
 */
export const createOpenSearchService = () => {
    const client = new Client({
        node: process.env.OPENSEARCH_URL || 'http://localhost:9200'
    })

    const indexName = INDEX_CONSTANTS.NAME
    const ragState = RAGService.createRagState(client)

    return {
        client,
        indexName,
        ragState
    }
}

/**
 * Initialize ML Commons features
 */
export const initializeMLCommons = async (state) => {
    return await RAGService.initialize(state.ragState)
}

/**
 * Execute conversational search using RAG
 */
export const conversationalSearch = async (state, query) => {
    return await RAGService.executeRagQuery(state.ragState, query, state.indexName)
}

/**
 * Ensure index exists with proper configuration
 */
export const ensureIndex = async (state) => {
    try {
        const exists = await state.client.indices.exists({
            index: state.indexName
        })

        if (!exists.body) {
            await state.client.indices.create({
                index: state.indexName,
                body: getIndexConfiguration()
            })
            logger.info('OpenSearch index created successfully with k-NN support')
        }
    } catch (error) {
        logger.error({error}, 'Failed to ensure index exists')
        throw new AppError('Failed to initialize search index')
    }
}

/**
 * Index a document with pages
 */
export const indexDocument = async (state, document) => {
    try {
        await ensureIndex(state)

        // Index publication (parent document)
        const publicationDoc = buildPublicationDocument(document)
        const pubResponse = await state.client.index({
            index: state.indexName,
            body: publicationDoc
        })

        const parentId = pubResponse.body._id

        // Index pages (children) in bulk
        if (document.pages && document.pages.length > 0) {
            await indexPages(state, document.pages, document.id, parentId)
        }

        logger.info({
            data: {documentId: document.id, pages: document.pages?.length || 0}
        }, 'Document indexed successfully')

        return parentId
    } catch (error) {
        logger.error({error, data: {documentId: document.id}}, 'Failed to index document')
        throw new AppError('Failed to index document')
    }
}

export const search = async (state, query, options = {}) => {
    try {
        const {
            size = SEARCH_CONSTANTS.DEFAULT_SIZE,
            from = SEARCH_CONSTANTS.DEFAULT_FROM,
            neural = false
        } = options

        const searchBody = neural
            ? buildNeuralSearchQuery(state, query, size, from)
            : buildKeywordSearchQuery(query, size, from)

        const response = await state.client.search({
            index: state.indexName,
            body: searchBody
        })

        return await formatSearchResults(response.body, state, query, neural)
    } catch (error) {
        logger.error({error, data: {query, options}}, 'Search failed')
        throw new AppError('Search failed')
    }
}

/**
 * Autocomplete suggestions
 */
export const autocomplete = async (state, query) => {
    try {
        const response = await state.client.search({
            index: state.indexName,
            body: QueryBuilder.buildAutocompleteQuery(query)
        })

        return response.body.hits.hits.map(hit => ({
            id: hit._source.document_id,
            title: hit._source.title,
            fileName: hit._source.file_name
        }))
    } catch (error) {
        logger.error({error, data: {query}}, 'Autocomplete failed')
        return []
    }
}

/**
 * Get all documents
 */
export const getAllDocuments = async (state) => {
    try {
        const response = await state.client.search({
            index: state.indexName,
            body: {
                query: {
                    term: {
                        relation: 'publication'
                    }
                },
                size: SEARCH_CONSTANTS.MAX_DOCUMENTS_SIZE,
                sort: [
                    {upload_date: {order: 'desc'}}
                ]
            }
        })

        return response.body.hits.hits.map(hit => ({
            id: hit._source.document_id,
            title: hit._source.title,
            fileName: hit._source.file_name,
            uploadDate: hit._source.upload_date,
            fileSize: hit._source.file_size
        }))
    } catch (error) {
        logger.error({error}, 'Failed to get all documents')
        throw new AppError('Failed to retrieve documents')
    }
}

/**
 * Delete a document
 */
export const deleteDocument = async (state, documentId) => {
    try {
        await state.client.deleteByQuery({
            index: state.indexName,
            body: {
                query: {
                    bool: {
                        should: [
                            {term: {document_id: documentId}},
                            {
                                has_parent: {
                                    parent_type: 'publication',
                                    query: {
                                        term: {document_id: documentId}
                                    }
                                }
                            }
                        ]
                    }
                }
            }
        })

        logger.info({data: {documentId}}, 'Document deleted from search index')
    } catch (error) {
        logger.error({error, data: {documentId}}, 'Failed to delete document')
        throw new AppError('Failed to delete document')
    }
}

/**
 * Get index configuration
 */
const getIndexConfiguration = () => {
    return {
        settings: {
            number_of_shards: INDEX_CONSTANTS.SHARDS,
            number_of_replicas: INDEX_CONSTANTS.REPLICAS,
            'index.knn': INDEX_CONSTANTS.KNN_ENABLED,
            'index.refresh_interval': INDEX_CONSTANTS.REFRESH_INTERVAL
        },
        mappings: {
            properties: {
                title: {
                    type: 'text',
                    analyzer: 'standard',
                    fields: {
                        keyword: {type: 'keyword'}
                    }
                },
                content: {
                    type: 'text',
                    analyzer: 'standard'
                },
                content_embedding: {
                    type: 'knn_vector',
                    dimension: 384,
                    method: {
                        name: 'hnsw',
                        space_type: INDEX_CONSTANTS.SPACE_TYPE,
                        engine: INDEX_CONSTANTS.ENGINE,
                        parameters: {
                            ef_construction: INDEX_CONSTANTS.HNSW_EF_CONSTRUCTION,
                            m: INDEX_CONSTANTS.HNSW_M
                        }
                    }
                },
                document_id: {type: 'keyword'},
                page_number: {type: 'integer'},
                file_name: {type: 'keyword'},
                upload_date: {type: 'date'},
                file_size: {type: 'long'},
                relation: {
                    type: 'join',
                    relations: {
                        publication: 'page'
                    }
                }
            }
        }
    }
}

/**
 * Build publication document
 */
const buildPublicationDocument = (document) => {
    return {
        title: document.title,
        document_id: document.id,
        file_name: document.fileName,
        upload_date: new Date().toISOString(),
        file_size: document.fileSize,
        relation: 'publication'
    }
}

/**
 * Index pages in bulk
 */
const indexPages = async (state, pages, documentId, parentId) => {
    const bulkBody = []
    const modelState = RAGService.getModelState(state.ragState)

    for (const page of pages) {
        // Generate embedding if model is available
        let embedding = null
        if (ModelService.getModelId(modelState)) {
            try {
                // Truncate content to model's max sequence length
                const truncatedContent = page.content.substring(0, 512)
                embedding = await ModelService.generateEmbedding(
                    state.client,
                    modelState,
                    truncatedContent
                )
            } catch (error) {
                logger.warn({error, pageNum: page.page_number}, 'Failed to generate embedding for page')
            }
        }

        bulkBody.push({
            index: {
                _index: state.indexName,
                routing: parentId
            }
        })

        bulkBody.push({
            content: page.content,
            content_embedding: embedding,
            page_number: page.page_number,
            document_id: documentId,
            relation: {
                name: 'page',
                parent: parentId
            }
        })
    }

    await state.client.bulk({body: bulkBody})
}
/**
 * Get more pages from a specific document
 */
export const loadMorePagesFromDocument = async (state, documentId, query, options = {}) => {
    try {
        const {from = 0, size = 10, neural = false} = options

        // Search only pages of this specific document
        const searchBody = {
            size: size,
            from: from,
            query: {
                bool: {
                    must: [
                        {term: {'relation.name': 'page'}},
                        {term: {'document_id': documentId}}
                    ],
                    should: neural && ModelService.getModelId(RAGService.getModelState(state.ragState)) ? [
                        {
                            neural: {
                                content_embedding: {
                                    query_text: query,
                                    model_id: ModelService.getModelId(RAGService.getModelState(state.ragState)),
                                    k: 100
                                }
                            }
                        }
                    ] : [
                        {match: {content: query}}
                    ],
                    minimum_should_match: 1
                }
            },
            highlight: {
                fields: {
                    content: {
                        fragment_size: 200,
                        number_of_fragments: 3,
                        pre_tags: ['<mark>'],
                        post_tags: ['</mark>']
                    }
                }
            },
            sort: ['_score']
        }

        const response = await state.client.search({
            index: state.indexName,
            body: searchBody
        })

        return {
            total: response.body.hits.total.value,
            pages: response.body.hits.hits.map(hit => ({
                pageNumber: hit._source.page_number,
                content: hit._source.content,
                score: hit._score,
                highlights: hit.highlight?.content || []
            }))
        }
    } catch (error) {
        logger.error({error}, 'Failed to load more pages')
        throw new AppError('Failed to load more pages')
    }
}

/**
 * Hybrid search using Reciprocal Rank Fusion (RRF)
 * Combines keyword and neural search results
 */
export const hybridSearchWithRRF = async (state, query, options = {}) => {
    try {
        const {
            size = SEARCH_CONSTANTS.DEFAULT_SIZE,
            from = SEARCH_CONSTANTS.DEFAULT_FROM
        } = options

        const modelState = RAGService.getModelState(state.ragState)
        const modelId = ModelService.getModelId(modelState)

        // If no model is available, fall back to keyword search
        if (!modelId) {
            logger.info('No model available, using keyword search only')
            return await search(state, query, {size, from, neural: false})
        }

        // Run both searches in parallel (fetch more than needed for RRF)
        const searchSize = size * 2 // Fetch 2x to ensure good coverage

        logger.info({query, searchSize}, 'Running hybrid search with RRF')

        const [keywordResults, neuralResults] = await Promise.all([
            search(state, query, {size: searchSize, from: 0, neural: false}),
            search(state, query, {size: searchSize, from: 0, neural: true})
        ])

        // Apply Reciprocal Rank Fusion
        const k = 60 // RRF constant
        const docScores = new Map()
        const docData = new Map()

        // Score keyword results
        keywordResults.documents.forEach((doc, index) => {
            const rank = index + 1
            const rrfScore = 1 / (k + rank)
            docScores.set(doc.id, (docScores.get(doc.id) || 0) + rrfScore)
            if (!docData.has(doc.id)) {
                docData.set(doc.id, doc)
            }
        })

        // Score neural results
        neuralResults.documents.forEach((doc, index) => {
            const rank = index + 1
            const rrfScore = 1 / (k + rank)
            docScores.set(doc.id, (docScores.get(doc.id) || 0) + rrfScore)
            if (!docData.has(doc.id)) {
                docData.set(doc.id, doc)
            }
        })

        // Sort by combined RRF score and apply pagination
        const sortedDocs = Array.from(docScores.entries())
            .sort((a, b) => b[1] - a[1]) // Sort by RRF score descending
            .slice(from, from + size) // Apply pagination
            .map(([docId, rrfScore]) => {
                const doc = docData.get(docId)
                return {
                    ...doc,
                    rrfScore: rrfScore.toFixed(4),
                    hybridSearch: true // Flag to indicate this is hybrid result
                }
            })

        logger.info({
            keywordCount: keywordResults.documents.length,
            neuralCount: neuralResults.documents.length,
            fusedCount: sortedDocs.length
        }, 'RRF fusion complete')

        return {
            total: docScores.size, // Total unique documents found
            documents: sortedDocs,
            metadata: {
                hybridSearch: true,
                keywordResultsCount: keywordResults.total,
                neuralResultsCount: neuralResults.total,
                fusedResultsCount: docScores.size
            }
        }
    } catch (error) {
        logger.error({error, data: {query, options}}, 'Hybrid search failed')
        throw new AppError('Hybrid search failed')
    }
}
/**
 * Build keyword search query
 */
const buildKeywordSearchQuery = (query, size, from) => {
    return QueryBuilder.buildKeywordSearchQuery(query, size, from)
}

/**
 * Build neural search query
 */
const buildNeuralSearchQuery = (state, query, size, from) => {
    const modelState = RAGService.getModelState(state.ragState)
    const modelId = ModelService.getModelId(modelState)
    return QueryBuilder.buildNeuralSearchQuery(query, modelId, size, from)
}

/**
 * Format search results with page counts
 */
const formatSearchResults = async (response, state, query, neural) => {
    const documentsWithCounts = await Promise.all(response.hits.hits.map(async (hit) => {
        // Count total matching pages for this document
        let totalMatchingPages = 0
        try {
            const modelState = RAGService.getModelState(state.ragState)
            const modelId = ModelService.getModelId(modelState)

            const pageCountResponse = await state.client.count({
                index: state.indexName,
                body: {
                    query: {
                        bool: {
                            must: [
                                {term: {'relation.name': 'page'}},
                                {term: {'document_id': hit._source.document_id}}
                            ],
                            should: neural && modelId ? [
                                {
                                    neural: {
                                        content_embedding: {
                                            query_text: query,
                                            model_id: modelId,
                                            k: 100
                                        }
                                    }
                                }
                            ] : [
                                {match: {content: query}}
                            ],
                            minimum_should_match: 1
                        }
                    }
                }
            })
            totalMatchingPages = pageCountResponse.body.count
        } catch (error) {
            logger.warn({error, documentId: hit._source.document_id}, 'Failed to count pages')
        }

        // Around lines 449-463
        return {
            id: hit._source.document_id,
            title: hit._source.title,
            fileName: hit._source.file_name,
            uploadDate: hit._source.upload_date,
            score: hit._score,
            titleHighlights: hit.highlight?.title || [],
            totalMatchingPages: totalMatchingPages,
            pages: hit.inner_hits?.page?.hits?.hits?.map(pageHit => ({
                pageNumber: pageHit._source.page_number,
                content: pageHit._source.content,
                score: pageHit._score,  // ← ADD THIS LINE
                highlights: pageHit.highlight?.content || []
            })) || []
        }
    }))

    return {
        total: response.hits.total.value,
        documents: documentsWithCounts
    }
}

// Lazy singleton instance - pure functional approach
let serviceState = null

const getOrCreateServiceState = () => {
    if (!serviceState) {
        try {
            serviceState = createOpenSearchService()
            logger.info('OpenSearch service state created successfully')
        } catch (error) {
            logger.error({error: error.message}, 'Failed to create OpenSearch service state')
            throw error
        }
    }
    return serviceState
}

const OpenSearchServiceInstance = {
    get client() {
        return getOrCreateServiceState().client
    },

    initializeMLCommons() {
        return initializeMLCommons(getOrCreateServiceState())
    },

    conversationalSearch(query) {
        return conversationalSearch(getOrCreateServiceState(), query)
    },

    ensureIndex() {
        return ensureIndex(getOrCreateServiceState())
    },

    indexDocument(document) {
        return indexDocument(getOrCreateServiceState(), document)
    },

    search(query, options) {
        return search(getOrCreateServiceState(), query, options)
    },

    autocomplete(query) {
        return autocomplete(getOrCreateServiceState(), query)
    },

    getAllDocuments() {
        return getAllDocuments(getOrCreateServiceState())
    },

    deleteDocument(documentId) {
        return deleteDocument(getOrCreateServiceState(), documentId)
    },

    // ADD THIS METHOD
    loadMorePagesFromDocument(documentId, query, options) {
        return loadMorePagesFromDocument(getOrCreateServiceState(), documentId, query, options)
    },

    hybridSearchWithRRF(query, options) {
        return hybridSearchWithRRF(getOrCreateServiceState(), query, options)
    }
}

export default OpenSearchServiceInstance