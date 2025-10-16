import {buildLogger} from '../../utils/logger.js'
import {SCORING_CONSTANTS} from '../../config/constants.js'
import * as SentenceScoringService from './SentenceScoringService.js'

const logger = buildLogger(import.meta.url)

/**
 * SummarizationService - Functional implementation
 * Generate extractive summaries with intelligent ranking
 */

/**
 * Generate advanced extractive summary
 */
export const generateAdvancedSummary = (query, hits) => {
    if (!hits || hits.length === 0) {
        return "I couldn't find any documents matching your query. Please try different search terms or upload more documents."
    }

    // Extract and score all sentences
    const scoredSentences = SentenceScoringService.extractAndScoreSentences(query, hits)

    if (scoredSentences.length === 0) {
        return `Found ${hits.length} document(s) but couldn't extract relevant content. The documents may need to be reprocessed.`
    }

    // Sort by relevance score
    scoredSentences.sort((a, b) => b.score - a.score)

    // Build intelligent summary
    let summary = determineQueryIntent(query) + '\n\n'

    // Select top sentences with diversity
    const selectedSentences = SentenceScoringService.selectDiverseSentences(scoredSentences, 10)

    // Group by document for better flow
    const grouped = SentenceScoringService.groupByDocument(selectedSentences)

    Object.entries(grouped).forEach(([docTitle, sentences], idx) => {
        if (idx > 0) summary += '\n\n'

        summary += `**From "${docTitle}":**\n`

        sentences.forEach((sent, sentIdx) => {
            const prefix = sentences.length > 1 ? `${sentIdx + 1}. ` : ''
            summary += `${prefix}${sent.text} *(page ${sent.page})*\n`
        })
    })

    // Add synthesis
    summary += '\n' + generateSynthesis(query, selectedSentences, hits)

    return summary
}

/**
 * Determine query intent for better intro
 */
const determineQueryIntent = (query) => {
    const lower = query.toLowerCase()

    if (/^what\s+is|^what\s+are|^what's/.test(lower)) {
        return `Here's what I found about ${query.replace(/^what\s+(is|are)\s+/i, '')}:`
    } else if (/^how\s+(do|does|can|to)/.test(lower)) {
        return `Here's how to ${query.replace(/^how\s+(do|does|can|to)\s+/i, '')}:`
    } else if (/^why/.test(lower)) {
        return `Here's why ${query.replace(/^why\s+/i, '')}:`
    } else if (/^when/.test(lower)) {
        return `Information about when ${query.replace(/^when\s+/i, '')}:`
    } else if (/^where/.test(lower)) {
        return `Information about where ${query.replace(/^where\s+/i, '')}:`
    }

    return `Based on your query "${query}", here's what I found:`
}

/**
 * Generate synthesis/conclusion
 */
const generateSynthesis = (query, sentences, hits) => {
    const docCount = new Set(sentences.map(s => s.doc)).size
    const pageCount = new Set(sentences.map(s => `${s.doc}-${s.page}`)).size

    let synthesis = `\n---\n💡 **Summary:** `

    if (docCount === 1) {
        synthesis += `This information comes from "${sentences[0].doc}"`
    } else {
        synthesis += `This information is drawn from ${docCount} document${docCount > 1 ? 's' : ''}`
    }

    synthesis += `, spanning ${pageCount} page${pageCount > 1 ? 's' : ''}.`

    // Add confidence indicator
    const avgScore = sentences.reduce((acc, s) => acc + s.score, 0) / sentences.length
    if (avgScore > SCORING_CONSTANTS.HIGH_RELEVANCE_THRESHOLD) {
        synthesis += ` The relevance to your query is **high**.`
    } else if (avgScore > SCORING_CONSTANTS.MODERATE_RELEVANCE_THRESHOLD) {
        synthesis += ` The relevance to your query is **moderate**.`
    } else {
        synthesis += ` Consider refining your query for better results.`
    }

    return synthesis
}