import {buildLogger} from '../../utils/logger.js'
import {SUMMARIZATION_CONSTANTS} from '../../config/constants.js'

const logger = buildLogger(import.meta.url)

/**
 * SentenceScoringService - Functional implementation
 * Score and rank sentences for summarization
 */

/**
 * Extract and score sentences from search results
 */
export const extractAndScoreSentences = (query, hits) => {
    const queryTerms = query.toLowerCase()
        .split(/\s+/)
        .filter(t => t.length > SUMMARIZATION_CONSTANTS.MIN_TERM_LENGTH)
    const allSentences = []

    hits.forEach(hit => {
        const docTitle = hit._source.title
        const docScore = hit._score

        if (hit.inner_hits?.page?.hits?.hits) {
            hit.inner_hits.page.hits.hits.forEach(pageHit => {
                const pageNum = pageHit._source.page_number
                let content = ''

                // Prefer highlighted content
                if (pageHit.highlight?.content) {
                    content = pageHit.highlight.content.join(' ')
                    content = content.replace(/<\/?em>/g, '')
                } else {
                    content = pageHit._source.content
                }

                // Split into sentences
                const sentences = content
                    .split(/[.!?]+/)
                    .map(s => s.trim())
                    .filter(s =>
                        s.length > SUMMARIZATION_CONSTANTS.MIN_SENTENCE_LENGTH &&
                        s.length < SUMMARIZATION_CONSTANTS.MAX_SENTENCE_LENGTH
                    )

                sentences.forEach(sentence => {
                    const score = scoreSentence(sentence, queryTerms, docScore)

                    if (score > 0) {
                        allSentences.push({
                            text: sentence,
                            doc: docTitle,
                            page: pageNum,
                            score: score
                        })
                    }
                })
            })
        }
    })

    return allSentences
}

/**
 * Score a sentence based on query relevance
 */
export const scoreSentence = (sentence, queryTerms, docScore) => {
    const lowerSentence = sentence.toLowerCase()
    let score = 0

    // Query term frequency
    queryTerms.forEach(term => {
        const regex = new RegExp(term, 'gi')
        const matches = (lowerSentence.match(regex) || []).length
        score += matches * SUMMARIZATION_CONSTANTS.TERM_FREQUENCY_WEIGHT
    })

    // Boost for query term proximity
    if (queryTerms.length > 1) {
        const proximityScore = calculateProximityScore(queryTerms, lowerSentence)
        score += proximityScore
    }

    // Penalize very long or very short sentences
    if (sentence.length < 50 || sentence.length > 400) {
        score *= SUMMARIZATION_CONSTANTS.LENGTH_PENALTY
    }

    // Boost from document relevance
    score *= (1 + docScore / 10)

    return score
}

/**
 * Select diverse sentences to avoid repetition
 */
export const selectDiverseSentences = (scored, maxCount = SUMMARIZATION_CONSTANTS.MAX_SENTENCES) => {
    const selected = []
    const usedDocs = new Map()

    for (const sent of scored) {
        if (selected.length >= maxCount) break

        // Limit sentences per document
        const docCount = usedDocs.get(sent.doc) || 0
        if (docCount >= SUMMARIZATION_CONSTANTS.MAX_SENTENCES_PER_DOCUMENT) {
            continue
        }

        // Check for similarity with already selected
        const isDuplicate = selected.some(s =>
            calculateSimilarity(s.text, sent.text) > SUMMARIZATION_CONSTANTS.SIMILARITY_THRESHOLD
        )

        if (!isDuplicate) {
            selected.push(sent)
            usedDocs.set(sent.doc, docCount + 1)
        }
    }

    return selected
}

/**
 * Calculate similarity between two texts (Jaccard similarity)
 */
export const calculateSimilarity = (text1, text2) => {
    const words1 = new Set(text1.toLowerCase().split(/\s+/))
    const words2 = new Set(text2.toLowerCase().split(/\s+/))

    const intersection = new Set([...words1].filter(w => words2.has(w)))
    const union = new Set([...words1, ...words2])

    return intersection.size / union.size
}

/**
 * Group sentences by document
 */
export const groupByDocument = (sentences) => {
    const grouped = {}
    sentences.forEach(sent => {
        if (!grouped[sent.doc]) {
            grouped[sent.doc] = []
        }
        grouped[sent.doc].push(sent)
    })
    return grouped
}

/**
 * Calculate proximity score for query terms
 */
const calculateProximityScore = (queryTerms, sentence) => {
    let minDistance = Infinity

    for (let i = 0; i < queryTerms.length - 1; i++) {
        const idx1 = sentence.indexOf(queryTerms[i])
        const idx2 = sentence.indexOf(queryTerms[i + 1])

        if (idx1 !== -1 && idx2 !== -1) {
            minDistance = Math.min(minDistance, Math.abs(idx2 - idx1))
        }
    }

    if (minDistance < SUMMARIZATION_CONSTANTS.PROXIMITY_THRESHOLD) {
        return (SUMMARIZATION_CONSTANTS.PROXIMITY_THRESHOLD - minDistance) / 10
    }

    return 0
}