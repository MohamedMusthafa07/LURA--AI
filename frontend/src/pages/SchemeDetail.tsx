import { ArrowLeft, Bookmark, BookmarkCheck, ClipboardPlus, ExternalLink, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import EligibilityChecker from '../components/EligibilityChecker'
import { categoryLabel } from '../components/SchemeCard'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useLang } from '../context/LangContext'
import { api } from '../lib/api'
import type { Scheme } from '../types'

function Section({ title, items, ordered = false }: { title: string; items: string[]; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul'
  return (
    <section className="card">
      <h2 className="text-xl">{title}</h2>
      <List className={`mt-3 space-y-2 pl-5 text-ink-900 ${ordered ? 'list-decimal' : 'list-disc'}`}>
        {items.map((x, i) => <li key={i}>{x}</li>)}
      </List>
    </section>
  )
}

export default function SchemeDetail() {
  const { id = '' } = useParams()
  const { t } = useLang()
  const { user } = useAuth()
  const { saved, toggleSave, tracking, addTracking, notify } = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const [scheme, setScheme] = useState<Scheme | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    api.scheme(id)
      .then((s) => { if (active) setScheme(s) })
      .catch((e: Error & { status?: number }) => { if (active) setError(e.status === 404 ? t('not_found') : e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (loading) return <p>{t('loading')}</p>
  if (error || !scheme) {
    return (
      <div className="card text-center">
        <p role="alert" className="font-bold text-red-800">{error ?? t('not_found')}</p>
        <Link to="/schemes" className="btn-ghost mt-4"><ArrowLeft size={16} />{t('back_to_schemes')}</Link>
      </div>
    )
  }

  const needLogin = () => {
    notify('error', t('login_required'))
    navigate('/auth', { state: { from: location.pathname } })
  }
  const isSaved = saved.has(scheme.id)
  const tracked = tracking.find((r) => r.scheme_id === scheme.id)

  return (
    <div className="space-y-6">
      <Link to="/schemes" className="inline-flex items-center gap-1 text-sm font-bold text-ink-700 hover:underline"><ArrowLeft size={16} />{t('back_to_schemes')}</Link>

      <header>
        <div className="flex flex-wrap gap-2">
          <span className="chip bg-ink-50 text-ink-800">{categoryLabel(t, scheme.category)}</span>
          <span className={`chip ${scheme.level === 'Central' ? 'bg-saffron-100 text-saffron-600' : 'bg-leaf-100 text-leaf-700'}`}>
            {scheme.level === 'Central' ? t('level_central') : `${t('level_state')}: ${scheme.state}`}
          </span>
        </div>
        <h1 className="mt-3 text-3xl">{scheme.name}</h1>
        <p className="mt-2 max-w-3xl text-lg text-ink-800">{scheme.description}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={scheme.official_url} target="_blank" rel="noopener noreferrer" className="btn-accent"><ExternalLink size={18} />{t('official_site')}</a>
          <button type="button" className="btn-ghost" onClick={() => (user ? void toggleSave(scheme.id) : needLogin())} aria-pressed={isSaved}>
            {isSaved ? <BookmarkCheck size={18} className="text-leaf-600" /> : <Bookmark size={18} />}{isSaved ? t('saved') : t('save')}
          </button>
          {tracked ? (
            <Link to="/tracker" className="btn-ghost"><ClipboardPlus size={18} />{t('tracked')}<StatusBadge status={tracked.status} /></Link>
          ) : (
            <button type="button" className="btn-ghost" onClick={() => (user ? void addTracking(scheme.id) : needLogin())}><ClipboardPlus size={18} />{t('track')}</button>
          )}
        </div>
      </header>

      <div className="flex items-start gap-3 rounded-xl border border-saffron-500 bg-saffron-50 p-4 text-sm">
        <ShieldAlert className="mt-0.5 shrink-0 text-saffron-600" size={20} />
        <div>
          <p className="font-bold">{scheme.verification_status === 'verified' && scheme.last_verified ? `${t('verified_on')}: ${scheme.last_verified}` : t('unverified_title')}</p>
          {scheme.verification_status !== 'verified' && <p className="mt-1">{t('unverified_text')}</p>}
          <p className="mt-1">{t('source_label')}: {scheme.source}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t('benefits')} items={scheme.benefits} />
        <Section title={t('eligibility')} items={scheme.eligibility} />
        <Section title={t('documents')} items={scheme.documents} />
        <Section title={t('how_to_apply')} items={scheme.how_to_apply} ordered />
      </div>

      <EligibilityChecker scheme={scheme} />
    </div>
  )
}
