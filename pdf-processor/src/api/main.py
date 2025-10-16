from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import logging
import os
from ..services.processor import PDFProcessorService
from ..utils.logger import setup_logger

# Setup logging
setup_logger()
logger = logging.getLogger(__name__)

app = FastAPI(title="PDF Processor API", version="1.0.0")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

processor_service = PDFProcessorService()

@app.post("/process")
async def process_pdf(
    file: UploadFile = File(...),
    document_id: str = Form(...),
    title: str = Form(...)
):
    """Process a PDF file and extract text content"""

    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    try:
        # Save uploaded file temporarily
        temp_path = f"/tmp/{document_id}.pdf"
        with open(temp_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)

        # Process the PDF
        result = await processor_service.process_pdf(temp_path, document_id, title)

        # Clean up temp file
        os.remove(temp_path)

        logger.info(f"Successfully processed PDF: {document_id}")
        return result

    except Exception as e:
        logger.error(f"Error processing PDF {document_id}: {str(e)}")
        # Clean up temp file on error
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "pdf-processor"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)