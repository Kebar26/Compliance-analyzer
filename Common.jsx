import { CLASSES } from '../classification.js'

export function Logo({ className = 'h-9 w-9' }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#2563eb" />
      <path d="M16 6l8 3v6c0 5-3.4 8.6-8 11-4.6-2.4-8-6-8-11V9l8-3z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12.5 16l2.5 2.5 4.5-5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Header({ view, setView, hasResult }) {
  const tab = (id, label, disabled) => (
    <button
      key={id}
      disabled={disabled}
      onClick={() => setView(id)}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
        view === id ? 'bg-brand-50 text-brand-700' : 'text-navy-700 hover:bg-slate-100'
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {label}
    </button>
  )
  return (
    <header className="sticky top-0 z-10 border-b border-navy-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <button onClick={() => setView('dashboard')} className="flex items-center gap-3 text-left">
          <Logo />
          <div className="leading-tight">
            <div className="text-base font-semibold">UAE Business Compliance Analyzer</div>
            <div className="hidden text-xs text-navy-500 sm:block">Preliminary regulatory screening</div>
          </div>
        </button>
        <nav className="flex items-center gap-1" aria-label="Main">
          {tab('dashboard', 'Dashboard')}
          {tab('results', 'Results', !hasResult)}
          {tab('rules', 'Rules')}
        </nav>
      </div>
    </header>
  )
}

export function Badge({ cls, children }) {
  const c = CLASSES[cls]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${c.badge}`}>
      <span className={`h-2 w-2 rounded-full ${c.dot}`} />
      {children || c.label}
    </span>
  )
}

export function Card({ className = '', children }) {
  return <section className={`rounded-2xl border border-navy-100 bg-white p-5 shadow-card sm:p-6 ${className}`}>{children}</section>
}

export function Disclaimer({ text }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="note">
      <strong className="font-semibold">Preliminary screening only. </strong>
      {text ||
        'This tool does not provide legal advice or definitive legal determinations. Requirements differ between emirates and free zones and change over time. Verify every finding with the relevant UAE authority or a qualified legal professional.'}
    </div>
  )
}

export function ErrorBanner({ message, onClose }) {
  if (!message) return null
  return (
    <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <span>{message}</span>
      {onClose && (
        <button onClick={onClose} className="font-semibold underline">
          Dismiss
        </button>
      )}
    </div>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
