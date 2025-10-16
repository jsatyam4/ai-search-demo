/**
 * Application-wide constants
 * Following DRY principle - Define once, use everywhere
 */

export const SEARCH_CONSTANTS = {
    DEFAULT_SIZE: 20,
    MAX_SIZE: 100,
    DEFAULT_FROM: 0,
    DEFAULT_BOOST_TITLE: 3,
    DEFAULT_BOOST_NEURAL_TITLE: 2,
    DEFAULT_INNER_HITS_SIZE: 50,
    FRAGMENT_SIZE: 150,
    FRAGMENT_SIZE_LARGE: 500,
    NUMBER_OF_FRAGMENTS: 3,
    NUMBER_OF_FRAGMENTS_LARGE: 5,
    AUTOCOMPLETE_SIZE: 5,
    MAX_DOCUMENTS_SIZE: 100
}

export const ML_CONSTANTS = {
    MODEL_NAME: 'huggingface/sentence-transformers/all-MiniLM-L12-v2',
    MODEL_VERSION: '1.0.1',
    MODEL_FORMAT: 'TORCH_SCRIPT',
    EMBEDDING_DIMENSION: 384,
    MAX_SEQUENCE_LENGTH: 384,
    MODEL_TYPE: 'bert',
    FRAMEWORK_TYPE: 'sentence_transformers'
}

export const RAG_CONSTANTS = {
    MAX_SEARCH_RESULTS: 10,
    MAX_EXCERPTS: 15,
    MAX_TOKENS: 500,
    TEMPERATURE: 0.7,
    TOP_P: 0.9,
    SYSTEM_PROMPT: 'You are a helpful AI assistant that answers questions based on document content. Provide clear, concise answers with page references when available.'
}

export const SUMMARIZATION_CONSTANTS = {
    MAX_SENTENCES: 10,
    MIN_SENTENCE_LENGTH: 30,
    MAX_SENTENCE_LENGTH: 500,
    TERM_FREQUENCY_WEIGHT: 10,
    PROXIMITY_THRESHOLD: 100,
    LENGTH_PENALTY: 0.7,
    MAX_SENTENCES_PER_DOCUMENT: 2,
    SIMILARITY_THRESHOLD: 0.7,
    MIN_TERM_LENGTH: 2
}

export const SCORING_CONSTANTS = {
    HIGH_RELEVANCE_THRESHOLD: 50,
    MODERATE_RELEVANCE_THRESHOLD: 20,
    PROXIMITY_BONUS_DIVISOR: 10,
    DOC_SCORE_BOOST_DIVISOR: 10,
    RRF_CONSTANT: 60
}

export const TASK_CONSTANTS = {
    MAX_WAIT_ATTEMPTS: 60,
    WAIT_INTERVAL_MS: 3000,
    PROGRESS_LOG_INTERVAL: 5
}

export const INDEX_CONSTANTS = {
    NAME: 'pdf-documents',
    SHARDS: 1,
    REPLICAS: 0,
    REFRESH_INTERVAL: '5s',
    KNN_ENABLED: true,
    HNSW_EF_CONSTRUCTION: 128,
    HNSW_M: 24,
    SPACE_TYPE: 'l2',
    ENGINE: 'nmslib'
}

