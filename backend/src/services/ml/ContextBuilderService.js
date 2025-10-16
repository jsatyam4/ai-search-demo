import {buildLogger} from '../../utils/logger.js'
import {RAG_CONSTANTS} from '../../config/constants.js'

const logger = buildLogger(import.meta.url)

/**
 * ContextBuilderService - Functional implementation
 * Build context from search results and format sources
 */
/**
 * Enhanced context building with better information extraction
 */
export const buildContextFromResults = (hits) => {
    let context = ''
    let excerptCount = 0
    const maxExcerpts = RAG_CONSTANTS.MAX_EXCERPTS
    const processedContent = new Set() // Avoid duplicate content

    // Group hits by document for better organization
    const docGroups = groupHitsByDocument(hits)
    
    Object.entries(docGroups).forEach(([docTitle, docHits]) => {
        if (excerptCount >= maxExcerpts) return

        context += `\n📄 **${docTitle}**\n`
        
        // Sort pages by relevance score
        const sortedPages = docHits
            .flatMap(hit => hit.inner_hits?.page?.hits?.hits || [])
            .sort((a, b) => b._score - a._score)

        sortedPages.forEach(pageHit => {
            if (excerptCount >= maxExcerpts) return

            const pageNum = pageHit._source.page_number
            let excerpts = []

            // Process highlighted content
            if (pageHit.highlight?.content) {
                excerpts = pageHit.highlight.content
                    .map(highlight => cleanHighlight(highlight))
                    .filter(text => text.length > 50 && !processedContent.has(text))
            } else if (pageHit._source.content) {
                // Extract smart excerpts from full content
                excerpts = extractSmartExcerpts(pageHit._source.content, 3)
                    .filter(text => !processedContent.has(text))
            }

            excerpts.forEach(excerpt => {
                if (excerptCount >= maxExcerpts) return
                
                processedContent.add(excerpt)
                context += `   📍 Page ${pageNum}: ${excerpt}\n`
                excerptCount++
            })
        })
    })

    logger.debug({excerptCount, documentsProcessed: Object.keys(docGroups).length}, 
                 'Enhanced context built from search results')
    
    return context
}

/**
 * Group hits by document for better organization
 */
const groupHitsByDocument = (hits) => {
    return hits.reduce((groups, hit) => {
        const title = hit._source.title
        if (!groups[title]) {
            groups[title] = []
        }
        groups[title].push(hit)
        return groups
    }, {})
}

/**
 * Clean highlighted text
 */
const cleanHighlight = (highlight) => {
    return highlight
        .replace(/<\/?mark>/g, '') // Remove highlight tags
        .replace(/<\/?em>/g, '')   // Remove emphasis tags
        .trim()
}

/**
 * Extract smart excerpts from content
 */
const extractSmartExcerpts = (content, maxExcerpts = 3) => {
    const sentences = content.match(/[^.!?]+[.!?]+/g) || []
    const excerpts = []
    
    // Take first few sentences and some from middle/end
    if (sentences.length > 0) {
        excerpts.push(sentences[0]?.trim()) // First sentence
        
        if (sentences.length > 3) {
            const midIndex = Math.floor(sentences.length / 2)
            excerpts.push(sentences[midIndex]?.trim()) // Middle sentence
        }
        
        if (sentences.length > 1) {
            excerpts.push(sentences[sentences.length - 1]?.trim()) // Last sentence
        }
    }
    
    return excerpts.filter(Boolean).slice(0, maxExcerpts)
}

/**
 * Enhanced source formatting with more metadata
 */
export const formatSources = (hits) => {
    return hits.map(hit => ({
        id: hit._source.document_id,
        title: hit._source.title,
        fileName: hit._source.file_name,
        score: hit._score,
        relevanceLevel: getRelevanceLevel(hit._score),
        pageCount: hit.inner_hits?.page?.hits?.hits?.length || 0,
        uploadDate: hit._source.upload_date
    }))
}

/**
 * Determine relevance level for UI display
 */
const getRelevanceLevel = (score) => {
    if (score > 10) return 'high'
    if (score > 5) return 'medium'
    return 'low'
}