import { useState } from 'react'
import { Header } from './components/Common.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Results from './pages/Results.jsx'
import Rules from './pages/Rules.jsx'

export default function App() {
  const [view, setView] = useState('dashboard')
  const [result, setResult] = useState(null)

  const show = (r) => {
    setResult(r)
    setView('results')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-screen">
      <Header view={view} setView={setView} hasResult={!!result} />
      <main>
        {view === 'dashboard' && <Dashboard onResult={show} openHistory={show} />}
        {view === 'results' && result && <Results result={result} onNew={() => setView('dashboard')} />}
        {view === 'rules' && <Rules />}
      </main>
      <footer className="no-print mx-auto max-w-6xl px-4 pb-8 text-center text-xs text-navy-500">
        UAE Business Compliance Analyzer · University project · Not legal advice
      </footer>
    </div>
  )
}
