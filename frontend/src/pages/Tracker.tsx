import { ShieldAlert, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import LoginPrompt from '../components/LoginPrompt'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useLang } from '../context/LangContext'
import { useAllSchemes } from '../lib/hooks'
import type { TKey } from '../lib/i18n'
import { TRACKING_STATUSES, type TrackingRow, type TrackingStatus } from '../types'

function NotesBox({ row }: { row: TrackingRow }) {
  const { t } = useLang()
  const { updateTracking, notify } = useData()
  const [value, setValue] = useState(row.notes ?? '')
  const dirty = value !== (row.notes ?? '')
  const save = async () => {
    if (!dirty) return
    const ok = await updateTracking(row.id, { notes: value.trim() === '' ? null : value.trim() })
    if (ok) notify('ok', t('tr_notes_saved'))
  }
  return (
    <div>
      <label className="label" htmlFor={`n-${row.id}`}>{t('tr_notes')}</label>
      <textarea id={`n-${row.id}`} className="field" rows={2} maxLength={1000} value={value} placeholder={t('tr_notes_ph')} onChange={(e) => setValue(e.target.value)} onBlur={() => void save()} />
    </div>
  )
}

export default function Tracker() {
  const { t } = useLang()
  const { user, loading: authLoading } = useAuth()
  const { tracking, loading, addTracking, updateTracking, removeTracking } = useData()
  const { schemes, loading: sLoading, error, reload } = useAllSchemes()
  const [pick, setPick] = useState('')
  const [status, setStatus] = useState<TrackingStatus>('planning')
  const [adding, setAdding] = useState(false)

  if (authLoading) return <p>{t('loading')}</p>
  if (!user) return <LoginPrompt title={t('tr_title')} />

  const nameOf = (id: string) => schemes.find((s) => s.id === id)?.name ?? id
  const available = schemes.filter((s) => !tracking.some((r) => r.scheme_id === s.id))

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pick) return
    setAdding(true)
    await addTracking(pick, status)
    setAdding(false)
    setPick('')
    setStatus('planning')
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl">{t('tr_title')}</h1>
      <div className="flex items-start gap-3 rounded-xl border border-saffron-500 bg-saffron-50 p-4 text-sm font-bold">
        <ShieldAlert className="mt-0.5 shrink-0 text-saffron-600" size={20} />
        <p>{t('tr_disclaimer')}</p>
      </div>

      {error && (
        <div role="alert" className="card border-red-200 bg-red-50">
          <p className="font-bold text-red-800">{error}</p>
          <button type="button" className="btn-ghost mt-3" onClick={reload}>{t('retry')}</button>
        </div>
      )}

      <form onSubmit={onAdd} className="card grid gap-4 md:grid-cols-[2fr_1fr_auto] md:items-end">
        <div>
          <label className="label" htmlFor="t-scheme">{t('tr_add_title')}</label>
          <select id="t-scheme" className="field" value={pick} onChange={(e) => setPick(e.target.value)} disabled={sLoading || available.length === 0}>
            <option value="">{available.length === 0 && !sLoading ? t('tr_all_added') : t('tr_pick')}</option>
            {available.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="t-status">{t('tr_status')}</label>
          <select id="t-status" className="field" value={status} onChange={(e) => setStatus(e.target.value as TrackingStatus)}>
            {TRACKING_STATUSES.map((s) => <option key={s} value={s}>{t(`status_${s}` as TKey)}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary" disabled={!pick || adding}>{adding ? t('tr_saving') : t('tr_add')}</button>
      </form>

      {(loading || sLoading) && <p>{t('loading')}</p>}
      {!loading && !sLoading && tracking.length === 0 && <div className="card text-center"><p className="font-bold">{t('tr_empty')}</p></div>}

      <div className="space-y-4">
        {tracking.map((row) => (
          <article key={row.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg"><Link to={`/schemes/${row.scheme_id}`} className="hover:underline">{nameOf(row.scheme_id)}</Link></h2>
                <div className="mt-2"><StatusBadge status={row.status} /></div>
              </div>
              <button type="button" className="btn-danger" onClick={() => void removeTracking(row.id)} aria-label={`${t('remove')}: ${nameOf(row.scheme_id)}`}>
                <Trash2 size={16} />{t('remove')}
              </button>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="label" htmlFor={`s-${row.id}`}>{t('tr_status')}</label>
                <select id={`s-${row.id}`} className="field" value={row.status} onChange={(e) => void updateTracking(row.id, { status: e.target.value as TrackingStatus })}>
                  {TRACKING_STATUSES.map((s) => <option key={s} value={s}>{t(`status_${s}` as TKey)}</option>)}
                </select>
              </div>
              <NotesBox row={row} />
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
