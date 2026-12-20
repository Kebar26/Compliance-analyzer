"""UAE Business Compliance Analyzer - Flask API."""

import os
from datetime import datetime, timezone

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from analyzer import MAX_ANALYSIS_CHARS, AnalysisError, analyze_document, load_rules  # noqa: E402
from extraction import MAX_FILE_BYTES, ExtractionError, extract_text  # noqa: E402

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_BYTES + 1024 * 1024  # file + multipart overhead
CORS(app, resources={r"/api/*": {"origins": os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")}})

MAX_TEXT_CHARS_ACCEPTED = 500_000


def error_response(code: str, message: str, status: int):
    return jsonify({"error": {"code": code, "message": message}}), status


@app.errorhandler(ExtractionError)
def handle_extraction_error(err: ExtractionError):
    return error_response(err.code, err.message, err.status)


@app.errorhandler(AnalysisError)
def handle_analysis_error(err: AnalysisError):
    return error_response(err.code, err.message, err.status)


@app.errorhandler(413)
def handle_too_large(_err):
    return error_response("file_too_large", f"The file is larger than the {MAX_FILE_BYTES // (1024 * 1024)} MB limit.", 413)


@app.errorhandler(404)
def handle_not_found(_err):
    return error_response("not_found", "Endpoint not found.", 404)


@app.errorhandler(Exception)
def handle_unexpected(err: Exception):
    app.logger.exception("Unhandled error: %s", err)
    return error_response("server_error", "An unexpected server error occurred.", 500)


@app.get("/api/health")
def health():
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    return jsonify(
        {
            "status": "ok",
            "api_key_configured": bool(key) and not key.startswith("your-"),
            "model": os.environ.get("OPENAI_MODEL", "gpt-4o"),
            "max_file_mb": MAX_FILE_BYTES // (1024 * 1024),
        }
    )


@app.get("/api/rules")
def rules_summary():
    """Public summary of the rules database (used for the dashboard and transparency)."""
    rules = load_rules()
    return jsonify(
        {
            "meta": rules["meta"],
            "classifications": rules["classifications"],
            "categories": [
                {
                    "id": c["id"],
                    "activity_name": c["activity_name"],
                    "default_classification": c["default_classification"],
                    "verification": c["verification"],
                }
                for c in rules["categories"]
            ],
        }
    )


@app.post("/api/upload")
def upload():
    """Upload a PDF/DOCX, extract its text and return it (nothing is stored on disk)."""
    file = request.files.get("file")
    if file is None or not file.filename:
        return error_response("no_file", "No file was provided.", 400)
    data = file.read()
    text = extract_text(file.filename, data)
    return jsonify(
        {
            "filename": file.filename,
            "size_bytes": len(data),
            "characters": len(text),
            "words": len(text.split()),
            "will_truncate": len(text) > MAX_ANALYSIS_CHARS,
            "text": text,
        }
    )


@app.post("/api/analyze")
def analyze():
    """Analyse extracted proposal text against the compliance rules."""
    payload = request.get_json(silent=True) or {}
    text = (payload.get("text") or "").strip()
    filename = payload.get("filename")
    if not text:
        return error_response("empty_document", "No document text was provided for analysis.", 400)
    if len(text) > MAX_TEXT_CHARS_ACCEPTED:
        return error_response("text_too_long", "The document text is too long to analyse.", 413)

    result = analyze_document(text, filename)
    result["analysed_at"] = datetime.now(timezone.utc).isoformat()
    return jsonify(result)


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG", "0") == "1",
    )
