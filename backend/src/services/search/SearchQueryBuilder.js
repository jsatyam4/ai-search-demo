import {SEARCH_CONSTANTS} from '../../config/constants.js'

/**
 * SearchQueryBuilder - Functional implementation
 * Build complex OpenSearch queries step by step
 */

/**
 * Create a new query builder
 */
export const createQueryBuilder = () => {
    return {
        query: {},
        size: SEARCH_CONSTANTS.DEFAULT_SIZE,
        from: SEARCH_CONSTANTS.DEFAULT_FROM
    }
}

/**
 * Set size and pagination
 */
export const withPagination = (queryBody, size, from) => {
    return {
        ...queryBody,
        size: size || SEARCH_CONSTANTS.DEFAULT_SIZE,
        from: from || SEARCH_CONSTANTS.DEFAULT_FROM
    }
}

/**
 * Add title match query
 */
export const withTitleMatch = (queryBody, query, boost = SEARCH_CONSTANTS.DEFAULT_BOOST_TITLE) => {
    const boolQuery = queryBody.query.bool || {should: []}

    return {
        ...queryBody,
        query: {
            bool: {
                ...boolQuery,
                should: [
                    ...(boolQuery.should || []),
                    {
                        match: {
                            title: {
                                query: query,
                                boost: boost
                            }
                        }
                    }
                ]
            }
        }
    }
}

/**
 * Add has_child query for page content
 */
export const withPageContentSearch = (queryBody, query, options = {}) => {
    const {
        innerHitsSize = SEARCH_CONSTANTS.DEFAULT_INNER_HITS_SIZE,
        fragmentSize = SEARCH_CONSTANTS.FRAGMENT_SIZE,
        numberOfFragments = SEARCH_CONSTANTS.NUMBER_OF_FRAGMENTS
    } = options

    const boolQuery = queryBody.query.bool || {should: []}

    return {
        ...queryBody,
        query: {
            bool: {
                ...boolQuery,
                should: [
                    ...(boolQuery.should || []),
                    {
                        has_child: {
                            type: 'page',
                            query: {
                                match: {
                                    content: query
                                }
                            },
                            inner_hits: {
                                size: innerHitsSize,
                                _source: ['content', 'page_number'],
                                highlight: {
                                    fields: {
                                        content: {
                                            fragment_size: fragmentSize,
                                            number_of_fragments: numberOfFragments,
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
        }
    }
}

/**
 * Add neural search query
 */
export const withNeuralSearch = (queryBody, query, modelId, k = 20) => {
    const boolQuery = queryBody.query.bool || {should: []}

    return {
        ...queryBody,
        query: {
            bool: {
                ...boolQuery,
                should: [
                    ...(boolQuery.should || []),
                    {
                        neural: {
                            content_embedding: {
                                query_text: query,
                                model_id: modelId,
                                k: k
                            }
                        }
                    }
                ]
            }
        }
    }
}

/**
 * Add autocomplete query
 */
export const withAutocomplete = (queryBody, query, boost = 2) => {
    const boolQuery = queryBody.query.bool || {should: []}

    return {
        ...queryBody,
        query: {
            bool: {
                ...boolQuery,
                should: [
                    ...(boolQuery.should || []),
                    {
                        match_phrase_prefix: {
                            title: {
                                query: query,
                                boost: boost
                            }
                        }
                    }
                ]
            }
        }
    }
}

/**
 * Add autocomplete for page content
 */
export const withPageAutocomplete = (queryBody, query) => {
    const boolQuery = queryBody.query.bool || {should: []}

    return {
        ...queryBody,
        query: {
            bool: {
                ...boolQuery,
                should: [
                    ...(boolQuery.should || []),
                    {
                        has_child: {
                            type: 'page',
                            query: {
                                match_phrase_prefix: {
                                    content: query
                                }
                            },
                            inner_hits: {
                                size: 1
                            }
                        }
                    }
                ]
            }
        }
    }
}

/**
 * Add minimum should match
 */
export const withMinimumShouldMatch = (queryBody, value = 1) => {
    if (queryBody.query.bool) {
        return {
            ...queryBody,
            query: {
                ...queryBody.query,
                bool: {
                    ...queryBody.query.bool,
                    minimum_should_match: value
                }
            }
        }
    }
    return queryBody
}

/**
 * Add highlighting
 */
export const withHighlight = (queryBody, fields = ['title']) => {
    return {
        ...queryBody,
        highlight: {
            fields: fields.reduce((acc, field) => {
                acc[field] = {}
                return acc
            }, {})
        }
    }
}

/**
 * Add source filtering
 */
export const withSourceFilter = (queryBody, fields) => {
    return {
        ...queryBody,
        _source: fields
    }
}

/**
 * Add sorting
 */
export const withSort = (queryBody, sortConfig) => {
    return {
        ...queryBody,
        sort: sortConfig
    }
}

/**
 * Add term query
 */
export const withTermQuery = (queryBody, field, value) => {
    return {
        ...queryBody,
        query: {
            term: {
                [field]: value
            }
        }
    }
}

/**
 * Build keyword search query (helper function)
 */
export const buildKeywordSearchQuery = (query, size, from) => {
    let queryBody = createQueryBuilder()
    queryBody = withPagination(queryBody, size, from)
    queryBody = withTitleMatch(queryBody, query, SEARCH_CONSTANTS.DEFAULT_BOOST_TITLE)
    queryBody = withPageContentSearch(queryBody, query)
    queryBody = withMinimumShouldMatch(queryBody, 1)
    queryBody = withHighlight(queryBody, ['title'])
    return queryBody
}

/**
 * Build neural search query (helper function)
 */
export const buildNeuralSearchQuery = (query, modelId, size, from) => {
    let queryBody = createQueryBuilder()
    queryBody = withPagination(queryBody, size, from)
    queryBody = withTitleMatch(queryBody, query, SEARCH_CONSTANTS.DEFAULT_BOOST_NEURAL_TITLE)
    queryBody = withNeuralPageContentSearch(queryBody, query, modelId)  // Use neural INSIDE has_child
    queryBody = withMinimumShouldMatch(queryBody, 1)
    queryBody = withHighlight(queryBody, ['title'])
    return queryBody
}


/**
 * Add neural search for page content (inside has_child)
 */
/**
 * Add neural search for page content (inside has_child)
 */
export const withNeuralPageContentSearch = (queryBody, query, modelId, options = {}) => {
    const {
        innerHitsSize = SEARCH_CONSTANTS.DEFAULT_INNER_HITS_SIZE,
        k = 20
    } = options

    const boolQuery = queryBody.query.bool || {should: []}

    return {
        ...queryBody,
        query: {
            bool: {
                ...boolQuery,
                should: [
                    ...(boolQuery.should || []),
                    {
                        has_child: {
                            type: 'page',
                            query: {
                                neural: {
                                    content_embedding: {
                                        query_text: query,
                                        model_id: modelId,
                                        k: k
                                    }
                                }
                            },
                            inner_hits: {
                                size: innerHitsSize,
                                _source: ['content', 'page_number'],
                                from: 0,
                                // ADD THIS: Highlight query terms even in neural results
                                highlight: {
                                    fields: {
                                        content: {
                                            fragment_size: 200,
                                            number_of_fragments: 3,
                                            pre_tags: ['<mark>'],
                                            post_tags: ['</mark>'],
                                            // Use plain highlighter for neural search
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
        }
    }
}

/**
 * Extract relevant excerpt from content based on context
 * For neural search, we show the most relevant sentences
 */
export const extractSmartExcerpt = (content, maxLength = 300) => {
    if (!content) return ''

    // Split into sentences
    const sentences = content.match(/[^.!?]+[.!?]+/g) || [content]

    // If content is short enough, return it all
    if (content.length <= maxLength) {
        return content
    }

    // Take first 2-3 sentences that fit in maxLength
    let excerpt = ''
    for (const sentence of sentences) {
        if ((excerpt + sentence).length > maxLength) break
        excerpt += sentence
    }

    return excerpt.trim() || content.substring(0, maxLength) + '...'
}
/**
 * Build autocomplete query (helper function)w
 */
export const buildAutocompleteQuery = (query) => {
    let queryBody = createQueryBuilder()
    queryBody = withPagination(queryBody, SEARCH_CONSTANTS.AUTOCOMPLETE_SIZE, 0)
    queryBody = withAutocomplete(queryBody, query, 2)
    queryBody = withPageAutocomplete(queryBody, query)
    queryBody = withSourceFilter(queryBody, ['title', 'document_id', 'file_name'])
    return queryBody
}