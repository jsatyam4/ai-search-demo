/**
 * For neural search, highlight the most "important" words
 * Since we don't have exact matches, highlight:
 * - Named entities (proper nouns)
 * - Keywords (longer, meaningful words)
 * - Content chunks around these
 */
export const highlightSemanticContent = (text, searchTerm) => {
    // Extract potential keywords from search term
    const keywords = searchTerm.toLowerCase().split(/\s+/).filter(w => w.length > 3)

    // Find semantically related words (basic approach: find similar length, capitalized, or topic words)
    const words = text.split(/\b/)

    return words.map((word, idx) => {
        const lower = word.toLowerCase()

        // Highlight if:
        // 1. Exact match
        // 2. Starts with keyword
        // 3. Is capitalized (potential entity)
        // 4. Is a longer word (potentially important)
        const shouldHighlight =
            keywords.some(k => lower.includes(k)) ||
            (word.length > 6 && /^[A-Z]/.test(word)) ||
            keywords.some(k => k.includes(lower) || lower.includes(k))

        return {
            text: word,
            highlight: shouldHighlight,
            isEntity: /^[A-Z]/.test(word) && word.length > 2
        }
    })
}

/**
 * Render highlighted text with different styles for neural vs keyword
 */
export const renderSemanticHighlight = (text, searchTerm, isNeural = false) => {
    if (!isNeural) {
        // Regular highlighting for keyword search
        return text
    }

    // For neural search, show "semantic relevance"
    const highlighted = highlightSemanticContent(text, searchTerm)

    return highlighted.map((segment, idx) => (
        segment.highlight ? (
            <mark
                key={idx}
                style={{
                    backgroundColor: segment.isEntity ? '#e1bee7' : '#f3e5f5',
                    fontWeight: segment.isEntity ? 'bold' : 'normal',
                    padding: '1px 2px',
                    borderRadius: '2px'
                }}
            >
                {segment.text}
            </mark>
        ) : segment.text
    ))
}