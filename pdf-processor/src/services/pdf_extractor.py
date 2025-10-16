import logging
from uuid import uuid4
from apryse_sdk.PDFNetPython import PDFDoc, TextExtractor, PDFNet
from ..models.document import Document
from ..models.page import Page

logger = logging.getLogger(__name__)

class PDFExtractor:
    def __init__(self):
        # Initialize PDFNet
        # Note: You'll need to add your Apryse license key here
        # PDFNet.Initialize("YOUR_LICENSE_KEY_HERE")
        PDFNet.Initialize("demo:1728903401698:7e034a540300000000ac72063d05d29b80aa0b6e94a2af4b950f4cfc23")  # Demo mode - add license key for production

    def extract_text_from_pdf(self, pdf_path: str, document_id: str, title: str) -> Document:
        """Extract text and metadata from PDF file"""

        logger.info(f"Extracting text from PDF: {pdf_path}")

        document = PDFDoc(pdf_path)
        num_pages = document.GetPageCount()
        pages = []

        try:
            text_extractor = TextExtractor()
            try:
                for page_num in range(1, num_pages + 1):
                    page = document.GetPage(page_num)
                    page_text = self._extract_page_text(page, text_extractor)

                    if len(page_text.strip()) > 0:
                        page_obj = Page(
                            page_number=page_num,
                            content=page_text,
                            document_id=document_id
                        )
                        pages.append(page_obj)

            finally:
                text_extractor.Destroy()
        finally:
            document.Close()

        # Create document object
        doc = Document(
            id=document_id,
            title=title,
            pages=pages,
            total_pages=num_pages
        )

        logger.info(f"Extracted text from {len(pages)} pages with content (total: {num_pages} pages)")
        return doc

    def _extract_page_text(self, page, text_extractor) -> str:
        """Extract text from a single page"""
        text_extractor.Begin(page)
        return text_extractor.GetAsText()