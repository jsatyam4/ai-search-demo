import 'dotenv/config'
import {Client} from '@opensearch-project/opensearch'

const client = new Client({
    node: process.env.OPENSEARCH_URL || 'http://localhost:9200'
})

async function setup() {
    console.log('🚀 Setting up OpenSearch 2.17 with Local Models...\n')

    try {
        // Check version
        const info = await client.info()
        console.log(`✅ OpenSearch version: ${info.body.version.number}\n`)

        // Check ML Commons plugin
        console.log('🔍 Checking ML Commons plugin...')
        const plugins = await client.cat.plugins({format: 'json'})
        const hasMLPlugin = plugins.body.some(p => p.component === 'opensearch-ml')

        if (!hasMLPlugin) {
            console.log('❌ ML Commons plugin not found')
            process.exit(1)
        }
        console.log('✅ ML Commons plugin found\n')

        // Check for existing models
        const existingModels = await listModels()

        if (existingModels.length > 0) {
            console.log('✅ Found existing models:')
            existingModels.forEach(model => {
                console.log(`   • ${model.name || 'Unnamed'} (ID: ${model.model_id})`)
            })
            console.log('\n✨ Setup complete! Models are already registered.\n')
            process.exit(0)
        }

        // Register local sentence transformer model
        console.log('📦 Registering local sentence transformer model...')
        console.log('   This may take 5-10 minutes on first run...')
        const modelId = await registerLocalModel()
        console.log(`✅ Model registered: ${modelId}\n`)

        // Deploy the model
        console.log('🚀 Deploying model...')
        await deployModel(modelId)
        console.log('✅ Model deployed\n')

        console.log('🎉 Setup complete!')
        console.log('\n✨ Your OpenSearch now has:')
        console.log('   • Local sentence transformer model')
        console.log('   • Semantic search capabilities')
        console.log('   • Advanced extractive summarization')
        console.log('\n💡 Model ID:', modelId)
        console.log('\n🚀 You can now start your backend and use the chatbot!')

        process.exit(0)
    } catch (error) {
        console.error('❌ Setup failed:', error.message)
        if (error.meta?.body) {
            console.error('Details:', JSON.stringify(error.meta.body, null, 2))
        }
        process.exit(1)
    }
}

async function registerLocalModel() {
    const response = await client.transport.request({
        method: 'POST',
        path: '/_plugins/_ml/models/_register',
        body: {
            name: 'huggingface/sentence-transformers/all-MiniLM-L12-v2',
            version: '1.0.1',
            model_format: 'TORCH_SCRIPT',
            model_config: {
                model_type: 'bert',
                embedding_dimension: 384,
                framework_type: 'sentence_transformers',
                all_config: JSON.stringify({
                    max_seq_length: 384
                })
            }
        }
    })

    const taskId = response.body.task_id
    await waitForTask(taskId)

    const taskStatus = await client.transport.request({
        method: 'GET',
        path: `/_plugins/_ml/tasks/${taskId}`
    })

    return taskStatus.body.model_id
}

async function deployModel(modelId) {
    const response = await client.transport.request({
        method: 'POST',
        path: `/_plugins/_ml/models/${modelId}/_deploy`
    })

    const taskId = response.body.task_id
    await waitForTask(taskId)
}

async function listModels() {
    try {
        const response = await client.transport.request({
            method: 'GET',
            path: '/_plugins/_ml/models/_search',
            body: {query: {match_all: {}}, size: 10}
        })
        return response.body.hits?.hits?.map(hit => ({
            model_id: hit._id,
            name: hit._source?.name,
            ...hit._source
        })) || []
    } catch (error) {
        return []
    }
}

async function waitForTask(taskId, maxAttempts = 60) {
    for (let i = 0; i < maxAttempts; i++) {
        const response = await client.transport.request({
            method: 'GET',
            path: `/_plugins/_ml/tasks/${taskId}`
        })

        const state = response.body.state
        if (state === 'COMPLETED') {
            return response.body
        } else if (state === 'FAILED') {
            throw new Error(`Task failed: ${response.body.error}`)
        }

        if (i % 5 === 0) {
            console.log(`   Progress: ${state}... (${i * 3}s elapsed)`)
        }
        await new Promise(resolve => setTimeout(resolve, 3000))
    }
    throw new Error('Task timeout - model registration took too long')
}

setup()