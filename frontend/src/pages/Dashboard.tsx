import { Briefcase, GraduationCap, HeartPulse, Home, Wallet, Wheat, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import LoginPrompt from '../components/LoginPrompt'
import ProfileFields from '../components/ProfileFields'
import SchemeCard from '../components/SchemeCard'
import StatusBadge from '../components/StatusBadge'
import { CATEGORIES } from '../constants'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useLang } from '../context/LangContext'
import { api } from '../lib/api'
import { useAllSchemes } from '../lib/hooks'
import type { TKey } from '../lib/i18n'
import { formFromProfile, toProfile, validateForm, type FormErrors, type ProfileFormState } from '../lib/profileForm'
import type { Scheme } from '../types'

const ICONS: Record<string, typeof Wheat> = {
  cat_farmer: Wheat, cat_women: Users, cat_education: GraduationCap, cat_health: HeartPulse,
  cat_employment: Briefcase, cat_housing: Home, cat_finance: Wallet,
}

export default function Dashboard() {
  const { t } = useLang()
  const { user, loading: authLoading } = useAuth()
  const { profile, saved, tracking, saveProfile } = useData()
  const { schemes } = useAllSchemes()
  const [name, setName] = useState('')
  const [form, setForm] = useState<ProfileFormState>(formFromProfile(null))
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)
  const [recs, setRecs] = useState<{ scheme: Scheme; result: string }[] | null>(null)
  const [recError, setRecError] = useState<string | null>(null)

  useEffect(() => {
    setForm(formFromProfile(profile))
    setName(profile?.full_name ?? (user?.user_metadata?.full_name as string | undefined) ?? '')
  }, [profile, user])

  const hasProfile = Boolean(profile && (profile.age != null || profile.gender || profile.state || profile.occupation || profile.annual_income != null || profile.owns_land != null))

  useEffect(() => {
    if (!profile || !hasProfile) { setRecs(null); return }
    let active = true
    setRecError(null)
    api.recommend({ age: profile.age, gender: profile.gender, state: profile.state, occupation: profile.occupation, annual_income: profile.annual_income, owns_land: profile.owns_land })
      .then((r) => { if (active) setRecs(r.recommendations) })
      .catch((e: Error) => { if (active) setRecError(e.message) })
    return () => { active = false }
  }, [profile, hasProfile])

  if (authLoading) return <p>{t('loading')}</p>
  if (!user) {
    return (
      <div className="space-y-8">
        <LoginPrompt title={t('dash_guest_title')} text={t('dash_guest_text')} />
        <QuickAccess />
      </div>
    )
  }

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validateForm(form)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setSaving(true)
    await saveProfile(name.trim() || null, toProfile(form))
    setSaving(false)
  }

  const savedSchemes = schemes.filter((s) => saved.has(s.id)).slice(0, 3)
  const display = name || (user.user_metadata?.full_name as string | undefined) || user.email

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl">{t('dash_welcome')}, {display}</h1>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link to="/saved" className="card hover:bg-ink-50"><p className="text-3xl font-bold">{saved.size}</p><p className="text-sm text-ink-800">{t('dash_stats_saved')}</p></Link>
          <Link to="/tracker" className="card hover:bg-ink-50"><p className="text-3xl font-bold">{tracking.length}</p><p className="text-sm text-ink-800">{t('dash_stats_tracking')}</p></Link>
        </div>
      </header>

      <QuickAccess />

      <section aria-labelledby="rec-h">
        <h2 id="rec-h" className="text-2xl">{t('recommended')}</h2>
        {!hasProfile && <p className="mt-2 text-ink-800">{t('recommended_need_profile')}</p>}
        {hasProfile && <p className="mt-1 text-sm text-ink-800">{t('recommended_hint')}</p>}
        {recError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-bold text-red-800">{recError}</p>}
        {recs && recs.length === 0 && <p className="mt-3">{t('recommended_none')}</p>}
        {recs && recs.length > 0 && (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recs.map((r) => (
              <SchemeCard key={r.scheme.id} scheme={r.scheme}
                tag={r.result === 'likely_eligible' ? { text: t('eligible_tag'), tone: 'good' } : { text: t('check_tag'), tone: 'neutral' }} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card" aria-labelledby="sv-h">
          <div className="flex items-center justify-between"><h2 id="sv-h" className="text-xl">{t('saved_overview')}</h2><Link to="/saved" className="text-sm font-bold underline">{t('view_all')}</Link></div>
          {savedSchemes.length === 0 ? <p className="mt-3 text-ink-800">{t('nothing_yet')}</p> : (
            <ul className="mt-3 space-y-2">{savedSchemes.map((s) => <li key={s.id}><Link className="font-bold hover:underline" to={`/schemes/${s.id}`}>{s.name}</Link></li>)}</ul>
          )}
        </section>
        <section className="card" aria-labelledby="tr-h">
          <div className="flex items-center justify-between"><h2 id="tr-h" className="text-xl">{t('tracking_overview')}</h2><Link to="/tracker" className="text-sm font-bold underline">{t('view_all')}</Link></div>
          {tracking.length === 0 ? <p className="mt-3 text-ink-800">{t('nothing_yet')}</p> : (
            <ul className="mt-3 space-y-2">
              {tracking.slice(0, 4).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{schemes.find((s) => s.id === r.scheme_id)?.name ?? r.scheme_id}</span>
                  <StatusBadge status={r.status} />
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-ink-800">{t('tr_disclaimer')}</p>
        </section>
      </div>

      <section className="card" aria-labelledby="pf-h">
        <h2 id="pf-h" className="text-xl">{t('profile_title')}</h2>
        <p className="mt-1 text-sm text-ink-800">{t('profile_sub')}</p>
        <form onSubmit={onSave} className="mt-4 space-y-4" noValidate>
          <div className="max-w-md">
            <label className="label" htmlFor="pf-name">{t('full_name')}</label>
            <input id="pf-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </div>
          <ProfileFields value={form} onChange={setForm} errors={errors} idPrefix="pf" />
          <button type="submit" className="btn-accent" disabled={saving}>{saving ? t('profile_saving') : t('profile_save')}</button>
        </form>
      </section>
    </div>
  )
}

function QuickAccess() {
  const { t } = useLang()
  return (
    <section aria-labelledby="qa-h">
      <h2 id="qa-h" className="text-2xl">{t('quick_access')}</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        {CATEGORIES.map((c) => {
          const Icon = ICONS[c.key]
          return (
            <Link key={c.value} to={`/schemes?category=${encodeURIComponent(c.value)}`} className="card flex flex-col items-start gap-2 hover:bg-ink-50">
              <Icon className="text-saffron-600" size={24} />
              <span className="font-bold">{t(c.key as TKey)}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
