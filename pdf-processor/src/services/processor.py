# pdf-processor/src/services/processor.py
import logging
from .pdf_extractor import PDFExtractor
from ..models.document import Document

logger = logging.getLogger(__name__)

class PDFProcessorService:
    def __init__(self):
        self.extractor = PDFExtractor()
    
    async def process_pdf(self, pdf_path: str, document_id: str, title: str) -> dict:
        """Process PDF and return structured data"""
        try:
            document = self.extractor.extract_text_from_pdf(pdf_path, document_id, title)
            return document.to_dict()
        except Exception as e:
            logger.error(f"Error processing PDF: {str(e)}")
            raise