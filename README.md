# AI Document Search & Chat System

A sophisticated AI-powered document search and conversational interface that enables users to upload PDF documents, perform intelligent searches, and engage in natural language conversations about document content using Retrieval Augmented Generation (RAG).

## 🚀 Features

- **📄 PDF Document Upload & Processing**: Upload and automatically extract text content from PDF documents
- **🔍 Advanced Search**: Hybrid search combining keyword matching and semantic neural search
- **💬 AI Chat Interface**: Natural language conversations about your documents using RAG
- **🎯 Intelligent Highlighting**: Search results with highlighted matching terms
- **📊 Source Attribution**: All responses include citations and source references
- **⚡ Real-time Processing**: Fast document indexing and search responses
- **🎨 Modern UI**: Beautiful, responsive interface built with Material-UI

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │ PDF Processor   │
│   (React/Vite)  │◄──►│  (Node.js/      │◄──►│   (Python/      │
│   Port: 5173    │    │   Fastify)      │    │   FastAPI)      │
│                 │    │   Port: 3001    │    │   Port: 8001    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   OpenSearch    │
                       │   + ML Commons  │
                       │   Port: 9200    │
                       └─────────────────┘
```

## 🛠️ Tech Stack

### Frontend
- **React 18** - Modern React with hooks and functional components
- **Vite** - Fast build tool and dev server
- **Material-UI (MUI)** - React component library for beautiful UI
- **Axios** - HTTP client for API communication
- **HTML React Parser** - Safe HTML parsing for search highlighting
- **React-PDF** - PDF viewing capabilities

### Backend
- **Node.js** - JavaScript runtime
- **Fastify** - Fast and efficient web framework
- **OpenSearch Client** - Official OpenSearch JavaScript client
- **Zod** - TypeScript-first schema validation
- **Pino** - High-performance JSON logger
- **UUID** - Unique identifier generation

### PDF Processing Service
- **Python 3.11+** - Programming language
- **FastAPI** - Modern, fast web framework for building APIs
- **Apryse SDK** - Advanced PDF processing and text extraction
- **Pydantic** - Data validation using Python type hints
- **OpenSearch-py** - Python client for OpenSearch

### Search & AI
- **OpenSearch 2.17.1** - Search and analytics engine
- **ML Commons Plugin** - Machine learning capabilities for OpenSearch
- **RAG (Retrieval Augmented Generation)** - AI-powered document understanding
- **Semantic Search** - Neural search with embeddings
- **Hybrid Search** - Combines keyword and semantic search with RRF

### Infrastructure
- **Docker & Docker Compose** - Containerization and orchestration
- **OpenSearch Dashboards** - Data visualization and management

## 📋 Prerequisites

Before running this project locally, ensure you have:

- **Node.js 18+** and **npm** installed
- **Python 3.11+** and **pip** installed
- **Docker** and **Docker Compose** installed
- At least **8GB RAM** (OpenSearch requires significant memory)
- **Free ports**: 3001 (backend), 5173 (frontend), 8001 (PDF processor), 9200 (OpenSearch), 5601 (Dashboards)

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd ai_search_demo
```

### 2. Install All Dependencies
```bash
npm run install:all
```

This command will:
- Install root project dependencies
- Install backend Node.js dependencies
- Install frontend React dependencies  
- Install Python dependencies for PDF processor

### 3. Start OpenSearch Infrastructure
```bash
npm run docker:up
```

Wait for OpenSearch to start completely (usually 2-3 minutes). You can verify it's running by visiting:
- OpenSearch: http://localhost:9200
- OpenSearch Dashboards: http://localhost:5601

### 4. Start All Services
```bash
npm run dev
```

This starts all services concurrently:
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3001  
- **PDF Processor**: http://localhost:8001

## 🔧 Manual Setup (Alternative)

If you prefer to start services individually:

### Start OpenSearch
```bash
cd docker
docker-compose up -d
```

### Start Backend
```bash
cd backend
npm install
npm run dev
```

### Start Frontend
```bash
cd frontend
npm install
npm run dev
```

### Start PDF Processor
```bash
cd pdf-processor
pip install -r requirements.txt
python -m uvicorn src.api.main:app --reload --host 0.0.0.0 --port 8001
```

## 📱 Usage

### 1. Upload Documents
- Navigate to http://localhost:5173
- Use the file upload interface to upload PDF documents
- Documents are automatically processed and indexed

### 2. Search Documents
- Use the search interface to find information across your documents
- Supports both keyword and semantic search
- Results include highlighting and source attribution

### 3. Chat with Documents
- Use the AI chat interface to ask questions about your documents
- The system uses RAG to provide intelligent, contextual responses
- All answers include source citations and page references

### 4. View Search Results
- Browse search results with relevance scoring
- Expandable page previews with highlighted content
- Source document information and metadata

## 🔌 API Endpoints

### Backend (Port 3001)
- `GET /health` - Health check
- `POST /upload` - Upload PDF documents
- `GET /documents` - List all documents
- `POST /search` - Search documents
- `POST /chat` - AI chat interface

### PDF Processor (Port 8001)
- `GET /health` - Health check
- `POST /extract` - Extract text from PDF

## ⚙️ Configuration

### Environment Variables

Create `.env` files in respective directories:

**Backend (.env)**
```env
NODE_ENV=development
PORT=3001
OPENSEARCH_URL=http://localhost:9200
PDF_PROCESSOR_URL=http://localhost:8001
LOG_LEVEL=info
```

**PDF Processor (.env)**
```env
OPENSEARCH_URL=http://localhost:9200
```

### OpenSearch Configuration

The system automatically configures OpenSearch with:
- ML Commons plugin enabled
- RAG pipeline support  
- Semantic search capabilities
- Custom document indexing schema

## 🧪 Development

### Running Tests
```bash
npm test
```

### Development Mode
Each service supports hot reloading:
- Frontend: Vite hot module replacement
- Backend: Nodemon auto-restart
- PDF Processor: Uvicorn auto-reload

### Debugging
- Backend logs: JSON formatted with Pino
- Frontend: Browser developer tools
- OpenSearch: Dashboards at http://localhost:5601

## 🚀 Production Deployment

### Build Frontend
```bash
cd frontend
npm run build
```

### Docker Production Build
```bash
# Build all services
docker-compose -f docker-compose.prod.yml up --build
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🛟 Troubleshooting

### Common Issues

**OpenSearch won't start:**
- Ensure you have at least 8GB RAM available
- Check if ports 9200/5601 are already in use
- Verify Docker has sufficient resources allocated

**PDF processing fails:**
- Ensure Python dependencies are correctly installed
- Check if Apryse SDK license is valid (if required)
- Verify PDF files are not corrupted

**Search results empty:**
- Ensure documents are properly uploaded and indexed
- Check OpenSearch cluster health at http://localhost:9200/_cluster/health
- Verify ML Commons models are loaded

**Chat responses not working:**
- Ensure ML Commons plugin is properly initialized
- Check backend logs for RAG service errors
- Verify OpenSearch has sufficient memory for ML operations

### Getting Help

- Check the logs in each service
- Visit OpenSearch Dashboards for cluster insights
- Review the API endpoints for proper usage
- Ensure all services are running and accessible

---

**Happy Searching! 🔍✨**
