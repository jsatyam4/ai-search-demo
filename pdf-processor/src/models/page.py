from dataclasses import dataclass

@dataclass
class Page:
    page_number: int
    content: str
    document_id: str

    def to_dict(self):
        return {
            "page_number": self.page_number,
            "content": self.content,
            "document_id": self.document_id
        }