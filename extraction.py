"""Text extraction for uploaded proposals (PDF via PyMuPDF, DOCX via python-docx)."""

import io
import os

ALLOWED_EXTENSIONS = {".pdf", ".docx"}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB
MIN_TEXT_CHARS = 40


class ExtractionError(Exception):
    """Raised for any user-facing upload / extraction problem."""

    def __init__(self, code: str, message: str, status: int = 400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


def _extension(filename: str) -> str:
    return os.path.splitext(filename or "")[1].lower()


def validate_upload(filename: str, data: bytes) -> str:
    """Validate name, size and magic bytes. Returns the normalised extension."""
    if not filename:
        raise ExtractionError("no_file", "No file was provided.")
    ext = _extension(filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise ExtractionError(
            "unsupported_format",
            "Unsupported file type. Please upload a PDF or DOCX document.",
            415,
        )
    if len(data) == 0:
        raise ExtractionError("empty_file", "The uploaded file is empty.")
    if len(data) > MAX_FILE_BYTES:
        raise ExtractionError(
            "file_too_large",
            f"The file is larger than the {MAX_FILE_BYTES // (1024 * 1024)} MB limit.",
            413,
        )
    # Guard against renamed files (e.g. a .txt renamed to .pdf).
    if ext == ".pdf" and not data.lstrip()[:5] == b"%PDF-":
        raise ExtractionError("unreadable_file", "This file does not look like a valid PDF.", 422)
    if ext == ".docx" and not data[:2] == b"PK":
        raise ExtractionError("unreadable_file", "This file does not look like a valid DOCX document.", 422)
    return ext


def _extract_pdf(data: bytes) -> str:
    import pymupdf  # PyMuPDF

    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as exc:  # corrupted file
        raise ExtractionError("unreadable_file", "The PDF could not be read. It may be corrupted.", 422) from exc

    try:
        if doc.needs_pass:
            raise ExtractionError(
                "password_protected", "This PDF is password protected. Please remove the password and try again.", 422
            )
        pages = []
        for page in doc:
            pages.append(page.get_text("text"))
        return "\n\n".join(pages)
    finally:
        doc.close()


def _extract_docx(data: bytes) -> str:
    from docx import Document

    try:
        document = Document(io.BytesIO(data))
    except Exception as exc:
        raise ExtractionError("unreadable_file", "The DOCX file could not be read. It may be corrupted.", 422) from exc

    parts = [p.text for p in document.paragraphs if p.text and p.text.strip()]
    for table in document.tables:
        for row in table.rows:
            cells = []
            for cell in row.cells:
                text = cell.text.strip()
                if text and text not in cells:
                    cells.append(text)
            if cells:
                parts.append(" | ".join(cells))
    return "\n".join(parts)


def extract_text(filename: str, data: bytes) -> str:
    """Return cleaned text from a PDF or DOCX file, or raise ExtractionError."""
    ext = validate_upload(filename, data)
    raw = _extract_pdf(data) if ext == ".pdf" else _extract_docx(data)

    # Normalise whitespace but keep paragraph breaks.
    lines = [" ".join(line.split()) for line in raw.splitlines()]
    text = "\n".join(line for line in lines if line).strip()

    if len(text) < MIN_TEXT_CHARS:
        raise ExtractionError(
            "empty_document",
            "No readable text was found in this document. If it is a scanned PDF, "
            "please upload a text-based version (OCR is not supported).",
            422,
        )
    return text
