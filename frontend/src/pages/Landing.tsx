import { Briefcase, ClipboardList, Bookmark, LayoutDashboard, Mic, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'
import type { TKey } from '../lib/i18n'

const CHIPS: { key: TKey; q: string }[] = [
  { key: 'chip_farmer', q: 'farmer' },
  { key: 'chip_student', q: 'scholarship' },
  { key: 'chip_women', q: 'women' },
  { key: 'chip_health', q: 'health' },
  { key: 'chip_jobs', q: 'skill' },
]

const FEATURES = [
  { icon: LayoutDashboard, t: 'f_dash_t', d: 'f_dash_d' },
  { icon: Mic, t: 'f_ai_t', d: 'f_ai_d' },
  { icon: Search, t: 'f_disc_t', d: 'f_disc_d' },
  { icon: ShieldCheck, t: 'f_elig_t', d: 'f_elig_d' },
  { icon: Bookmark, t: 'f_saved_t', d: 'f_saved_d' },
  { icon: ClipboardList, t: 'f_track_t', d: 'f_track_d' },
] as const

export default function Landing() {
  const { t } = useLang()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/schemes?q=${encodeURIComponent(term)}` : '/schemes')
  }

  return (
    <div className="space-y-16">
      <section className="rise pt-4 sm:pt-10">
        <p className="mb-4 flex items-center gap-2 text-sm font-bold text-leaf-700"><Sparkles size={16} />{t('tagline')}</p>
        <h1 className="max-w-3xl text-4xl leading-tight sm:text-6xl">{t('hero_title')}</h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-800">{t('hero_sub')}</p>

        <form onSubmit={onSearch} className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row" role="search">
          <label htmlFor="hero-search" className="sr-only">{t('search_label')}</label>
          <input id="hero-search" className="field flex-1 !py-3.5 text-base" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_placeholder')} maxLength={100} />
          <button type="submit" className="btn-accent !py-3.5 text-base"><Search size={18} />{t('search_btn')}</button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-ink-800">{t('popular')}:</span>
          {CHIPS.map((c) => (
            <Link key={c.q} to={`/schemes?q=${c.q}`} className="chip border border-ink-100 bg-white !px-3 !py-1.5 text-sm text-ink-900 hover:bg-ink-50">{t(c.key)}</Link>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/assistant" className="btn-primary"><Mic size={18} />{t('hero_cta_assistant')}</Link>
          <Link to={user ? '/dashboard' : '/auth'} className="btn-ghost"><Briefcase size={18} />{user ? t('nav_dashboard') : t('register')}</Link>
        </div>
      </section>

      <section aria-labelledby="feat-h">
        <h2 id="feat-h" className="text-2xl">{t('features_title')}</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, t: title, d }) => (
            <div key={title} className="card">
              <Icon className="text-saffron-600" size={26} />
              <h3 className="mt-3 text-lg">{t(title)}</h3>
              <p className="mt-1 text-sm text-ink-800">{t(d)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-ink-900 p-6 text-white sm:p-8">
        <h2 className="text-2xl !text-white">{t('aud_title')}</h2>
        <p className="mt-2 text-ink-100">{t('aud_list')}</p>
        <p className="mt-4 flex items-start gap-2 text-sm text-ink-100"><ShieldCheck className="mt-0.5 shrink-0 text-saffron-500" size={18} />{t('honest_note')}</p>
      </section>
    </div>
  )
}
