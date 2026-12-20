import { useEffect, useState } from 'react'
import UploadCard from '../components/UploadCard.jsx'
import { Card, Disclaimer, ErrorBanner } from '../components/Common.jsx'
import { CLASSES } from '../classification.js'
import { analyzeText, getHealth, uploadFile } from '../api.js'
import { clearHistory, loadHistory, saveToHistory } from '../history.js'

const STEPS = [
  ['Upload', 'Add your business proposal as a PDF or DOCX file.'],
  ['Analyze', 'The text is extracted and an AI model identifies the activities the business actually plans to carry out.'],
  ['Review', 'Each activity is compared with the UAE rules database and shown with its licensing or approval requirements.'],
]

export default function Dashboard({ onResult, openHistory }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState('')
  const [error, setError] = useState(null)
  const [health, setHealth] = useState(null)
  const [history, setHistory] = useState(loadHistory())

  useEffect(() => {
    getHealth().then(setHealth).catch(() => setHealth({ unreachable: true }))
  }, [])

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      setStage('Extracting text…')
      const doc = await uploadFile(file)
      setStage('Analysing with AI…')
      const result = await analyzeText(doc.text, doc.filename)
      setHistory(saveToHistory(result))
      onResult(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Screen a business proposal before you set up in the UAE</h1>
        <p className="mt-2 max-w-3xl text-navy-700">
          Upload a business proposal and get a first-pass view of activities that may be prohibited, need special licences or require additional
          approvals. The AI reads the document in context, so a passing mention of a topic does not trigger a flag.
        </p>
      </div>

      {health?.unreachable && (
        <ErrorBanner message="The backend is not reachable. Start the Flask server (see README) and refresh this page." />
      )}
      {health && !health.unreachable && !health.api_key_configured && (
        <ErrorBanner message="The OpenAI API key is not configured. Add OPENAI_API_KEY to backend/.env and restart the backend before analysing." />
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <h2 className="mb-4 text-lg font-semibold">Upload proposal</h2>
          <div className="mb-4">
            <ErrorBanner message={error} onClose={() => setError(null)} />
          </div>
          <UploadCard file={file} setFile={setFile} onSubmit={submit} busy={busy} stage={stage} onError={setError} />
          <p className="mt-4 text-xs text-navy-500">
            Supported formats: <strong>PDF</strong> (text-based, not scanned) and <strong>DOCX</strong>. Maximum 10 MB. Files are processed in memory and not
            stored. The extracted text is sent to OpenAI for analysis.
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">How it works</h2>
          <ol className="space-y-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{i + 1}</span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-navy-700">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 border-t border-navy-100 pt-4">
            <p className="mb-2 text-sm font-medium">Colour guide</p>
            <ul className="space-y-1.5 text-sm text-navy-700">
              {Object.entries(CLASSES).map(([k, c]) => (
                <li key={k} className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded-full ${c.dot}`} /> {c.label}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent analyses</h2>
          {history.length > 0 && (
            <button
              onClick={() => {
                clearHistory()
                setHistory([])
              }}
              className="text-sm text-navy-500 underline hover:text-navy-900"
            >
              Clear
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-navy-500">No analyses yet. Results are saved in this browser only.</p>
        ) : (
          <ul className="divide-y divide-navy-100">
            {history.map((h) => {
              const o = h.result.overall
              return (
                <li key={h.id}>
                  <button onClick={() => openHistory(h.result)} className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{h.result.filename || 'Untitled document'}</p>
                      <p className="text-xs text-navy-500">{new Date(h.result.analysed_at).toLocaleString()}</p>
                    </div>
                    <span className="shrink-0 text-sm text-navy-700">{o.headline}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Disclaimer />
    </div>
  )
}
