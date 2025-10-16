from dataclasses import dataclass
from typing import List, Optional
from .page import Page

@dataclass
class Document:
    id: str
    title: str
    pages: List[Page]
    total_pages: int

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "pages": [page.to_dict() for page in self.pages],
            "total_pages": self.total_pages
        }