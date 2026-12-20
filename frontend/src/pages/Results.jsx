import { Badge, Card, Disclaimer } from '../components/Common.jsx'
import { CLASSES, INVOLVEMENT_LABELS, OVERALL, VERIFICATION_LABELS } from '../classification.js'

function Tile({ cls, count, label }) {
  const c = CLASSES[cls]
  return (
    <div className={`rounded-xl p-4 ${c.tile}`}>
      <div className="text-3xl font-bold">{count}</div>
      <div className="text-sm font-medium">{label}</div>
    </div>
  )
}

function DistributionBar({ findings }) {
  const total = findings.length
  if (!total) return null
  const counts = Object.keys(CLASSES).map((k) => [k, findings.filter((f) => f.classification === k).length])
  return (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100" role="img" aria-label="Distribution of findings by classification">
        {counts.map(([k, n]) => n > 0 && <div key={k} className={CLASSES[k].bar} style={{ width: `${(n / total) * 100}%` }} title={`${CLASSES[k].short}: ${n}`} />)}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy-700">
        {counts.map(([k, n]) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${CLASSES[k].dot}`} /> {CLASSES[k].short} ({n})
          </span>
        ))}
      </div>
    </div>
  )
}

function Finding({ f }) {
  const c = CLASSES[f.classification]
  return (
    <article className={`rounded-xl border border-navy-100 border-l-4 bg-white p-5 shadow-card ${c.border}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-lg font-semibold">{f.activity_name}</h3>
        <Badge cls={f.classification}>{f.classification_label}</Badge>
      </div>
      <p className="mt-1 text-xs text-navy-500">
        {INVOLVEMENT_LABELS[f.involvement]} · AI confidence: {f.confidence}
      </p>

      <blockquote className="mt-4 rounded-lg bg-slate-50 p-3 text-sm italic text-navy-700">
        “{f.excerpt}”
        {!f.excerpt_verified && <span className="mt-1 block not-italic text-xs text-amber-700">Could not be matched exactly in the document text.</span>}
      </blockquote>

      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div className="sm:col-span-2">
          <dt className="font-semibold">Regulatory concern</dt>
          <dd className="mt-1 text-navy-700">{f.explanation}</dd>
          {f.ai_reasoning && <dd className="mt-2 text-navy-700"><span className="font-medium">Why it was identified: </span>{f.ai_reasoning}</dd>}
        </div>
        <div>
          <dt className="font-semibold">Relevant authority</dt>
          <dd className="mt-1 text-navy-700">
            <ul className="list-disc pl-5">{f.regulatory_authorities.map((a) => <li key={a}>{a}</li>)}</ul>
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Licensing / approvals</dt>
          <dd className="mt-1 text-navy-700">
            <ul className="list-disc pl-5">{f.licensing_requirements.map((a) => <li key={a}>{a}</li>)}</ul>
          </dd>
        </div>
        <div className="sm:col-span-2 rounded-lg bg-brand-50 p-3">
          <dt className="font-semibold text-brand-700">Recommended action</dt>
          <dd className="mt-1 text-navy-900">{f.recommended_action}</dd>
        </div>
        {f.uncertainty && (
          <div className="sm:col-span-2">
            <dt className="font-semibold">Uncertainty</dt>
            <dd className="mt-1 text-navy-700">{f.uncertainty}</dd>
          </div>
        )}
        {f.jurisdiction_notes && (
          <div className="sm:col-span-2">
            <dt className="font-semibold">Emirate / free zone note</dt>
            <dd className="mt-1 text-navy-700">{f.jurisdiction_notes}</dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-navy-100 pt-3 text-sm">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <a href={f.reference_url} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline">
            Official reference
          </a>
          {f.additional_references?.map((r) => (
            <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline">
              {r.title}
            </a>
          ))}
        </div>
        <span className="text-xs text-navy-500">Rule status: {VERIFICATION_LABELS[f.rule_verification.status]}</span>
      </div>
      {f.rule_verification.status !== 'verified_official' && <p className="mt-1 text-xs text-navy-500">{f.rule_verification.notes}</p>}
    </article>
  )
}

export default function Results({ result, onNew }) {
  const o = result.overall
  const tone = CLASSES[OVERALL[o.level]?.tone || 'regulated']

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Compliance screening results</h1>
          <p className="text-sm text-navy-500">
            {result.filename || 'Document'} · {new Date(result.analysed_at).toLocaleString()} · Rules v{result.rules_version} (reviewed {result.rules_last_reviewed})
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="rounded-lg border border-navy-300 px-4 py-2 text-sm font-medium hover:bg-white">
            Print / save PDF
          </button>
          <button onClick={onNew} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            New analysis
          </button>
        </div>
      </div>

      {result.warnings?.map((w) => (
        <div key={w} className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{w}</div>
      ))}

      <Card>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-navy-500">Overall assessment</h2>
        <div className="mt-2 flex items-center gap-3">
          <span className={`h-3 w-3 rounded-full ${tone.dot}`} />
          <p className="text-xl font-semibold">{o.headline}</p>
        </div>
        <p className="mt-2 text-navy-700">{o.text}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile cls="prohibited" count={o.flagged_count} label="Flagged (potentially prohibited)" />
          <Tile cls="restricted" count={o.restricted_count} label="Special licence required" />
          <Tile cls="regulated" count={o.additional_approval_count} label="Additional approval required" />
          <Tile cls="no_issue" count={o.no_issue_count} label="No apparent issue" />
        </div>
        <p className="mt-3 text-sm text-navy-700">
          {o.licensing_or_approval_count} {o.licensing_or_approval_count === 1 ? 'activity requires' : 'activities require'} a licence or additional approval.
        </p>
        <div className="mt-4">
          <DistributionBar findings={result.findings} />
        </div>
        <p className="mt-4 text-xs text-navy-500">This is an overall indication, not a pass or fail result. Review each finding below.</p>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Document summary</h2>
        <p className="mt-2 text-navy-700">{result.document_summary}</p>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Identified activities ({result.findings.length})</h2>
        {result.findings.length === 0 ? (
          <Card><p className="text-navy-700">No activities matching the current rules were identified in this proposal.</p></Card>
        ) : (
          result.findings.map((f) => <Finding key={f.category_id} f={f} />)
        )}
      </div>

      {result.not_flagged_mentions?.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold">Mentioned but not flagged</h2>
          <p className="mt-1 text-sm text-navy-500">The document touches these topics, but the AI judged they are not part of the proposed business.</p>
          <ul className="mt-4 space-y-4">
            {result.not_flagged_mentions.map((m, i) => (
              <li key={i} className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-medium">
                  {m.activity_name} <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-xs font-normal text-navy-500 ring-1 ring-navy-100">{INVOLVEMENT_LABELS[m.involvement]}</span>
                </p>
                <p className="mt-1 italic text-navy-700">“{m.excerpt}”</p>
                <p className="mt-1 text-navy-700">{m.reason}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="text-lg font-semibold">Recommendations</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-navy-700">
          {result.recommendations.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
        {result.information_gaps?.length > 0 && (
          <>
            <h3 className="mt-5 font-semibold">Information missing from the proposal</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-navy-700">
              {result.information_gaps.map((g, i) => <li key={i}>{g}</li>)}
            </ul>
          </>
        )}
        {result.uncovered_activities?.length > 0 && (
          <>
            <h3 className="mt-5 font-semibold">Activities not covered by the current rules</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-navy-700">
              {result.uncovered_activities.map((u, i) => <li key={i}><strong>{u.activity}:</strong> {u.note}</li>)}
            </ul>
          </>
        )}
      </Card>

      <Disclaimer text={result.disclaimer} />
    </div>
  )
}
