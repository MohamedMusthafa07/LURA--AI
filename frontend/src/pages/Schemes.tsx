import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import SchemeCard from '../components/SchemeCard'
import { CATEGORIES } from '../constants'
import { useLang } from '../context/LangContext'
import { api } from '../lib/api'
import type { TKey } from '../lib/i18n'
import type { Scheme } from '../types'

export default function Schemes() {
  const { t } = useLang()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const level = params.get('level') ?? ''
  const [input, setInput] = useState(q)
  const [schemes, setSchemes] = useState<Scheme[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)

  // Keep the box in sync when the URL changes (for example from the landing page chips).
  useEffect(() => { setInput(q) }, [q])

  const update = (next: Record<string, string>) => {
    const p = new URLSearchParams(params)
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p, { replace: true })
  }

  // Debounce typing into the URL query.
  useEffect(() => {
    if (input.trim() === q) return
    const id = window.setTimeout(() => update({ q: input.trim() }), 300)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    api.schemes({ q, category, level })
      .then((r) => { if (active) setSchemes(r.schemes) })
      .catch((e: Error) => { if (active) setError(e.message || t('err_load')) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, level, nonce])

  const hasFilters = Boolean(q || category || level)

  return (
    <div>
      <h1 className="text-3xl">{t('schemes_title')}</h1>
      <p className="mt-1 text-ink-800">{t('schemes_sub')}</p>

      <div className="card mt-6 grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <label className="label" htmlFor="s-q">{t('search_label')}</label>
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-700" />
            <input id="s-q" className="field !pl-9" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('search_placeholder')} maxLength={100} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="s-cat">{t('filter_category')}</label>
          <select id="s-cat" className="field" value={category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">{t('all_categories')}</option>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{t(c.key as TKey)}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s-level">{t('filter_level')}</label>
          <select id="s-level" className="field" value={level} onChange={(e) => update({ level: e.target.value })}>
            <option value="">{t('all_levels')}</option>
            <option value="Central">{t('level_central')}</option>
            <option value="State">{t('level_state')}</option>
          </select>
        </div>
      </div>

      <p className="mt-4 text-sm font-bold text-ink-800" aria-live="polite">
        {loading ? t('loading') : error ? '' : `${schemes.length} ${t('results_count')}`}
      </p>

      {error && (
        <div role="alert" className="card mt-4 border-red-200 bg-red-50">
          <p className="font-bold text-red-800">{error}</p>
          <button type="button" className="btn-ghost mt-3" onClick={() => setNonce((n) => n + 1)}>{t('retry')}</button>
        </div>
      )}

      {!loading && !error && schemes.length === 0 && (
        <div className="card mt-4 text-center">
          <p className="text-lg font-bold">{t('no_results')}</p>
          <p className="mt-1 text-ink-800">{t('no_results_hint')}</p>
          {hasFilters && <button type="button" className="btn-ghost mt-4" onClick={() => { setInput(''); setParams({}, { replace: true }) }}>{t('clear_filters')}</button>}
        </div>
      )}

      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {schemes.map((s) => <SchemeCard key={s.id} scheme={s} />)}
      </div>
    </div>
  )
}
