# UAE Business Compliance Analyzer

A small web app that screens a business proposal (PDF or DOCX) against a local set of UAE regulatory rules. An OpenAI model reads the proposal **in context** to decide which activities the business really plans to carry out, so a passing mention of "casino" in a bakery proposal is not flagged. Authorities, licensing requirements and official links always come from the local rules file, never from the AI.

> **Preliminary screening only. Not legal advice.** Requirements differ between emirates and free zones and change over time. Verify every finding with the relevant UAE authority or a qualified legal professional.

## Stack

| Part | Technology |
|---|---|
| Frontend | React (Vite) + Tailwind CSS |
| Backend | Python Flask |
| AI | OpenAI API (strict JSON-schema output) |
| Extraction | PyMuPDF (PDF), python-docx (DOCX) |
| Rules | `backend/data/compliance_rules.json` |

## Project layout

```
uae-compliance-analyzer/
├── backend/
│   ├── app.py                      Flask API
│   ├── extraction.py               PDF / DOCX text extraction + validation
│   ├── analyzer.py                 Prompt, OpenAI call, post-processing
│   ├── data/compliance_rules.json  10 rule categories
│   ├── scripts/run_scenarios.py    Runs the 4 required scenarios on the real API
│   ├── tests/test_pipeline.py      29 automated tests (fake AI client)
│   ├── requirements.txt
│   └── .env.example
├── frontend/                       React + Tailwind app
├── samples/                        4 sample proposals (PDF + DOCX)
└── README.md
```

## Setup

Requires **Python 3.10+**, **Node.js 18+** and an **OpenAI API key**.

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env              # Windows: copy .env.example .env
# edit .env and set OPENAI_API_KEY=sk-...
python app.py                     # http://127.0.0.1:5000
```

The key is read only on the server from `backend/.env` (git-ignored). It is never sent to the browser. `OPENAI_MODEL` defaults to `gpt-4o`; any chat model that supports structured outputs works.

### 2. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev                       # http://localhost:5173
```

Open http://localhost:5173. The dev server proxies `/api` to Flask, so no CORS setup is needed. The dashboard shows a warning if the backend is down or the API key is missing.

## Using it

1. Upload a PDF or DOCX (max 10 MB; PDFs must contain real text, scanned images are not OCR'd).
2. Click **Analyze proposal**. Text is extracted, then analysed by the AI.
3. Review the results page: overall assessment, counts, each finding (excerpt, classification, concern, authority, recommended action, official link), recommendations and a summary. Topics that were mentioned but judged not part of the business are listed separately under "Mentioned but not flagged".

Colours: **red** potentially prohibited · **orange** special licence · **blue** additional approval · **green** no apparent issue. Every badge also carries a text label.

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Status, whether an API key is configured |
| `GET /api/rules` | Rule categories and verification status |
| `POST /api/upload` | Multipart `file` → extracted text (nothing stored) |
| `POST /api/analyze` | JSON `{text, filename}` → structured findings |

Errors use `{"error": {"code", "message"}}` for unsupported or corrupt files, password-protected or empty PDFs, oversize files, missing API key, rate limits, timeouts and AI failures.

## How the AI is kept honest

- Each mention is classified as **core**, **supporting**, **passing mention**, **example/hypothetical** or **not part of the business**. Only core and supporting activities become findings.
- The model may only choose from the categories and classifications allowed by each rule. Anything else falls back to the rule default.
- Authorities, licensing requirements, explanations and URLs are copied from the rules file. The model cannot add legislation or links.
- Each excerpt is checked against the document text; unmatched excerpts are marked.
- Missing information (emirate, free zone, licence status) is reported as uncertainty and "information missing".
- The document is treated as untrusted data in the prompt (instructions inside it are ignored).
- Long documents are truncated at 60,000 characters and the result says so.

## Rules and verification status

Rules were checked on **2026-12-20** against official sources found at the time (u.ae, GCGRA, VARA, CBUAE, MOHAP, DHA, Dubai Municipality, Dubai DET, UAE Legislation portal, Ministry of Justice). Each rule records a status:

| Category | Status | Notes |
|---|---|---|
| Weapons | verified (official) | Federal Decree-Law 17/2019 |
| Lending | verified (official) | CBUAE licensing and Finance Companies Regulation |
| Gambling | partially verified | Emirate opt-in detail only from law-firm commentary |
| Alcohol | partially verified | No official commercial-licensing page found; emirate rules differ (Sharjah) |
| Tobacco | partially verified | Excise/marking/age rules official; retail licensing not verified |
| Crypto | partially verified | VARA official; DIFC/ADGM/SCA split from a law-firm comparison |
| Pharma | partially verified | MOHAP → Emirates Drug Establishment transition not fully mapped |
| Healthcare | partially verified | DHA and MOHAP official; Abu Dhabi not verified |
| Food | partially verified | Dubai Municipality only |
| Retail | partially verified | DET official; "regulated goods" statement from secondary sources |

The scope is deliberately small (10 categories, mostly Dubai-centred). Anything outside it appears under "Activities not covered by the current rules". Add or edit rules in `compliance_rules.json` (no code change needed).

## Testing

```bash
cd backend
python -m pytest                       # 29 tests, no API key needed
python scripts/run_scenarios.py        # the 4 required scenarios on the REAL API (needs key)
python scripts/run_scenarios.py docx   # same, with the DOCX samples
```

- `pytest` uses a **fake AI client**. It verifies extraction (all 8 sample files), validation, rule joining, counting, severity ordering, passing-mention handling, error mapping and the HTTP layer. It does not measure the real model's judgement.
- `run_scenarios.py` runs: (1) restaurant → food only, nothing red; (2) online gambling → gambling red; (3) alcohol distribution → alcohol orange; (4) bakery that uses gambling only as an example → gambling **not** flagged.
- Regenerate samples with `python ../samples/make_samples.py`.

## Limitations

- Preliminary screening, not a legal determination.
- Scanned PDFs are not supported (no OCR).
- Recent analyses are stored in the browser (localStorage) only.
- Rule coverage is limited to the 10 categories and is not a substitute for checking each authority.
- The text of your proposal is sent to OpenAI for analysis; avoid uploading confidential documents you are not allowed to share.
