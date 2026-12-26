
from pypdf import PdfReader
from docx import Document
from io import BytesIO


def extract_resume_text(file_bytes: bytes, filename: str) -> str:
    """
    Extract text from PDF or DOCX resume.
    """

    extension = filename.lower().split(".")[-1]

    if extension == "pdf":
        pdf = PdfReader(BytesIO(file_bytes))

        text = ""
        for page in pdf.pages:
            text += (page.extract_text() or "") + "\n"

    elif extension == "docx":
        document = Document(BytesIO(file_bytes))

        text = "\n".join(
            paragraph.text
            for paragraph in document.paragraphs
        )

        # Extract text from tables as well
        for table in document.tables:
            for row in table.rows:
                text += "\n" + " | ".join(
                    cell.text for cell in row.cells
                )

    else:
        raise ValueError("Only PDF and DOCX files are supported.")

    text = text.strip()

    if not text:
        raise ValueError(
            "No readable text found in resume. "
            "Scanned PDFs may require OCR."
        )

    return text
