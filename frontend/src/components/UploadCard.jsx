import { useRef, useState } from 'react'
import { Spinner } from './Common.jsx'

const MAX_MB = 10
const OK_EXT = ['.pdf', '.docx']

function validate(file) {
  const name = file.name.toLowerCase()
  if (!OK_EXT.some((e) => name.endsWith(e))) return 'Unsupported file type. Please upload a PDF or DOCX document.'
  if (file.size === 0) return 'This file is empty.'
  if (file.size > MAX_MB * 1024 * 1024) return `This file is larger than ${MAX_MB} MB.`
  return null
}

const fmt = (b) => (b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`)

export default function UploadCard({ file, setFile, onSubmit, busy, stage, onError }) {
  const inputRef = useRef(null)
  const [drag, setDrag] = useState(false)

  const pick = (f) => {
    if (!f) return
    const problem = validate(f)
    if (problem) {
      onError(problem)
      return
    }
    onError(null)
    setFile(f)
  }

  return (
    <div>
      {!file ? (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            pick(e.dataTransfer.files?.[0])
          }}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            drag ? 'border-brand-600 bg-brand-50' : 'border-navy-300 bg-slate-50'
          }`}
        >
          <svg className="mb-3 h-10 w-10 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L8 8m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
          </svg>
          <p className="font-medium">Drag and drop your business proposal here</p>
          <p className="mt-1 text-sm text-navy-500">PDF or DOCX, up to {MAX_MB} MB</p>
          <button
            onClick={() => inputRef.current?.click()}
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
          >
            Choose file
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-navy-100 bg-slate-50 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-xs font-bold text-brand-700">
              {file.name.split('.').pop().toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium" title={file.name}>
                {file.name}
              </p>
              <p className="text-sm text-navy-500">{fmt(file.size)}</p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="rounded-lg border border-navy-300 px-3 py-1.5 text-sm font-medium hover:bg-white disabled:opacity-50"
            >
              Replace
            </button>
            <button
              disabled={busy}
              onClick={() => setFile(null)}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <button
        disabled={!file || busy}
        onClick={onSubmit}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-navy-300"
      >
        {busy ? (
          <>
            <Spinner /> {stage}
          </>
        ) : (
          'Analyze proposal'
        )}
      </button>
      {busy && <p className="mt-2 text-center text-xs text-navy-500">AI analysis usually takes 10-40 seconds. Please keep this page open.</p>}
    </div>
  )
}
