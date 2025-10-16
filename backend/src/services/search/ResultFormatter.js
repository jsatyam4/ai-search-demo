/**
 * ResultFormatter - Functional implementation
 * Transforms raw OpenSearch responses into application-specific formats
 */

/**
 * Format search results
 */
export const formatSearchResults = (response) => {
    return {
        total: response.hits.total.value,
        documents: response.hits.hits.map(hit => formatDocument(hit))
    }
}

/**
 * Format autocomplete suggestions
 */
export const formatAutocompleteSuggestions = (response) => {
    return response.hits.hits.map(hit => ({
        id: hit._source.document_id,
        title: hit._source.title,
        fileName: hit._source.file_name
    }))
}

/**
 * Format document list
 */
export const formatDocumentList = (response) => {
    return response.hits.hits.map(hit => ({
        id: hit._source.document_id,
        title: hit._source.title,
        fileName: hit._source.file_name,
        uploadDate: hit._source.upload_date,
        fileSize: hit._source.file_size
    }))
}

/**
 * Format a single document
 */
const formatDocument = (hit) => {
    return {
        id: hit._source.document_id,
        title: hit._source.title,
        fileName: hit._source.file_name,
        uploadDate: hit._source.upload_date,
        score: hit._score,
        titleHighlights: hit.highlight?.title || [],
        pages: formatPages(hit.inner_hits?.page?.hits?.hits || [])
    }
}

/**
 * Format pages
 */
const formatPages = (pageHits) => {
    return pageHits.map(pageHit => ({
        pageNumber: pageHit._source.page_number,
        content: pageHit._source.content,
        highlights: pageHit.highlight?.content || []
    }))
}