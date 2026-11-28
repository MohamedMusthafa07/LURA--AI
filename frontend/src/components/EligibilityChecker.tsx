import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useData } from '../context/DataContext'
import { useLang } from '../context/LangContext'
import { api } from '../lib/api'
import type { TKey } from '../lib/i18n'
import { emptyForm, formFromProfile, toProfile, validateForm, type FormErrors, type ProfileFormState } from '../lib/profileForm'
import type { EligibilityCheck, EligibilityResponse, Scheme } from '../types'
import ProfileFields from './ProfileFields'

function formatValue(field: string, v: unknown, t: (k: TKey) => string): string {
  if (typeof v === 'boolean') return v ? t('opt_yes') : t('opt_no')
  if (field === 'gender') return t(`opt_${String(v)}` as TKey)
  if (field === 'occupation') return t(`occ_${String(v)}` as TKey)
  if (field === 'annual_income' && typeof v === 'number') return `Rs ${v.toLocaleString('en-IN')}`
  return String(v)
}

function formatExpected(c: EligibilityCheck, t: (k: TKey) => string): string {
  const e = c.expected
  switch (c.op) {
    case 'in': return (e as unknown[]).map((x) => formatValue(c.field, x, t)).join(', ')
    case 'gte': return `${formatValue(c.field, e, t)} +`
    case 'lte': return `≤ ${formatValue(c.field, e, t)}`
    case 'between': return `${(e as number[])[0]} – ${(e as number[])[1]}`
    default: return formatValue(c.field, e, t)
  }
}

const RESULT_STYLE = {
  likely_eligible: 'border-leaf-600 bg-leaf-50 text-leaf-700',
  likely_not_eligible: 'border-red-300 bg-red-50 text-red-800',
  insufficient_information: 'border-saffron-500 bg-saffron-50 text-saffron-600',
} as const

export default function EligibilityChecker({ scheme }: { scheme: Scheme }) {
  const { t } = useLang()
  const { profile } = useData()
  const [form, setForm] = useState<ProfileFormState>(emptyForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<EligibilityResponse | null>(null)

  // Prefill once from the saved profile (if the person is logged in and has one).
  useEffect(() => {
    if (profile) setForm(formFromProfile(profile))
  }, [profile])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validateForm(form)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setLoading(true)
    setError(null)
    try {
      setResult(await api.eligibility(scheme.id, toProfile(form)))
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : t('err_generic'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="card" aria-labelledby="chk-h">
      <h2 id="chk-h" className="text-xl">{t('chk_title')}</h2>
      <p className="mt-1 text-sm text-ink-800">{t('chk_sub')}</p>
      <form onSubmit={onSubmit} className="mt-4" noValidate>
        <ProfileFields value={form} onChange={setForm} errors={errors} idPrefix="chk" />
        <button type="submit" className="btn-accent mt-4" disabled={loading}>{loading ? t('chk_checking') : t('chk_btn')}</button>
      </form>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-bold text-red-800">{error}</p>}

      {result && (
        <div className="mt-6" aria-live="polite">
          <div className={`rounded-lg border-2 p-4 ${RESULT_STYLE[result.result]}`}>
            <p className="text-lg font-bold">{t(`res_${result.result}` as TKey)}</p>
            <p className="mt-1 text-sm text-ink-900">
              {!result.has_rules ? t('expl_no_rules') : t(`expl_${result.result}` as TKey)}
            </p>
          </div>

          {result.checks.length > 0 && (
            <div className="mt-4">
              <h3 className="text-base">{t('checks_title')}</h3>
              <ul className="mt-2 divide-y divide-ink-100 rounded-lg border border-ink-100">
                {result.checks.map((c, i) => (
                  <li key={i} className="flex items-start gap-3 p-3 text-sm">
                    {c.status === 'met' && <CheckCircle2 className="mt-0.5 shrink-0 text-leaf-600" size={20} aria-label={t('chk_met')} />}
                    {c.status === 'not_met' && <XCircle className="mt-0.5 shrink-0 text-red-700" size={20} aria-label={t('chk_not_met')} />}
                    {c.status === 'unknown' && <HelpCircle className="mt-0.5 shrink-0 text-saffron-600" size={20} aria-label={t('chk_unknown')} />}
                    <div>
                      <p className="font-bold">{t(`field_${c.field}` as TKey)}</p>
                      <p>{t('required')}: {formatExpected(c, t)}</p>
                      <p className="text-ink-800">
                        {c.status === 'unknown' ? t('chk_unknown') : `${t('you_entered')}: ${formatValue(c.field, c.actual, t)}`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.manual_checks.length > 0 && (
            <div className="mt-4 rounded-lg bg-ink-50 p-4">
              <h3 className="text-base">{t('manual_title')}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {result.manual_checks.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </div>
          )}
          <p className="mt-4 text-sm text-ink-800">{t('chk_disclaimer')}</p>
        </div>
      )}
    </section>
  )
}
