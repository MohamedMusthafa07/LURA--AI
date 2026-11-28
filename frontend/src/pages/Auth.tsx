import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLang } from '../context/LangContext'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Auth() {
  const { t } = useLang()
  const { user, configured, signIn, signUp } = useAuth()
  const location = useLocation()
  const state = location.state as { mode?: 'register'; from?: string } | null
  const [mode, setMode] = useState<'login' | 'register'>(state?.mode === 'register' ? 'register' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string; name?: string }>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null)

  if (user) return <Navigate to={state?.from && state.from.startsWith('/') ? state.from : '/dashboard'} replace />

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (!EMAIL_RE.test(email.trim())) errs.email = t('err_email')
    if (password.length < 8) errs.password = t('err_password')
    if (mode === 'register' && name.trim().length < 2) errs.name = t('err_name')
    setErrors(errs)
    setMessage(null)
    if (Object.keys(errs).length > 0) return
    setBusy(true)
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password)
      } else {
        const r = await signUp(email.trim(), password, name.trim())
        if (r.needsEmailConfirmation) {
          setMessage({ kind: 'ok', text: t('auth_check_email') })
          setMode('login')
          setPassword('')
        }
      }
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : t('err_generic') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl">{mode === 'login' ? t('auth_login_title') : t('auth_register_title')}</h1>
      {!configured && <p role="alert" className="mt-4 rounded-lg bg-saffron-50 p-3 text-sm font-bold text-saffron-600">{t('auth_need_config')}</p>}
      <form onSubmit={onSubmit} className="card mt-6 space-y-4" noValidate>
        {mode === 'register' && (
          <div>
            <label className="label" htmlFor="name">{t('full_name')}</label>
            <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
            {errors.name && <p className="mt-1 text-sm text-red-700">{errors.name}</p>}
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">{t('email')}</label>
          <input id="email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          {errors.email && <p className="mt-1 text-sm text-red-700">{errors.email}</p>}
        </div>
        <div>
          <label className="label" htmlFor="password">{t('password')}</label>
          <input id="password" type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          {errors.password && <p className="mt-1 text-sm text-red-700">{errors.password}</p>}
        </div>
        {message && <p role="alert" className={`rounded-lg p-3 text-sm font-bold ${message.kind === 'error' ? 'bg-red-50 text-red-800' : 'bg-leaf-50 text-leaf-700'}`}>{message.text}</p>}
        <button type="submit" className="btn-primary w-full" disabled={busy || !configured}>
          {busy ? t('auth_working') : mode === 'login' ? t('auth_submit_login') : t('auth_submit_register')}
        </button>
        <button type="button" className="w-full text-center text-sm font-bold text-ink-700 underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErrors({}); setMessage(null) }}>
          {mode === 'login' ? t('auth_to_register') : t('auth_to_login')}
        </button>
      </form>
    </div>
  )
}
