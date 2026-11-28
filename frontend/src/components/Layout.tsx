import { LogOut, Menu, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useLang } from '../context/LangContext'
import type { TKey } from '../lib/i18n'

const NAV: { to: string; key: TKey }[] = [
  { to: '/dashboard', key: 'nav_dashboard' },
  { to: '/schemes', key: 'nav_schemes' },
  { to: '/assistant', key: 'nav_assistant' },
  { to: '/saved', key: 'nav_saved' },
  { to: '/tracker', key: 'nav_tracker' },
]

export default function Layout({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useLang()
  const { user, signOut } = useAuth()
  const { toast, dismissToast } = useData()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-bold ${isActive ? 'bg-white/15 text-white' : 'text-ink-100 hover:bg-white/10'}`

  const onLogout = async () => {
    setOpen(false)
    await signOut()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex h-1.5" aria-hidden="true">
        <div className="flex-1 bg-saffron-500" /><div className="flex-1 bg-white" /><div className="flex-1 bg-leaf-600" />
      </div>
      <header className="sticky top-0 z-20 bg-ink-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link to="/" className="mr-2 flex items-center gap-2 text-xl font-bold tracking-wide text-white" onClick={() => setOpen(false)}>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-saffron-500 text-ink-950">L</span>
            {t('app_name')}
          </Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Main">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} className={linkClass}>{t(n.key)}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <div role="group" aria-label={t('language')} className="flex overflow-hidden rounded-lg border border-white/25 text-sm font-bold">
              {(['en', 'ta'] as const).map((l) => (
                <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l}
                  className={`px-3 py-1.5 ${lang === l ? 'bg-saffron-500 text-ink-950' : 'text-white hover:bg-white/10'}`}>
                  {l === 'en' ? 'EN' : 'தமிழ்'}
                </button>
              ))}
            </div>
            <div className="hidden items-center gap-2 md:flex">
              {user ? (
                <button type="button" onClick={onLogout} className="btn border border-white/25 text-white hover:bg-white/10"><LogOut size={16} />{t('logout')}</button>
              ) : (
                <>
                  <Link to="/auth" className="btn border border-white/25 text-white hover:bg-white/10">{t('login')}</Link>
                  <Link to="/auth" state={{ mode: 'register' }} className="btn-accent">{t('register')}</Link>
                </>
              )}
            </div>
            <button type="button" className="rounded-lg p-2 hover:bg-white/10 md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t('menu')}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {open && (
          <nav className="border-t border-white/10 px-4 pb-4 md:hidden" aria-label="Mobile">
            <div className="mt-2 flex flex-col gap-1">
              {NAV.map((n) => <NavLink key={n.to} to={n.to} className={linkClass} onClick={() => setOpen(false)}>{t(n.key)}</NavLink>)}
              {user ? (
                <button type="button" onClick={onLogout} className="mt-2 rounded-lg px-3 py-2 text-left text-sm font-bold text-ink-100 hover:bg-white/10">{t('logout')}</button>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Link to="/auth" className="btn border border-white/25 text-white" onClick={() => setOpen(false)}>{t('login')}</Link>
                  <Link to="/auth" state={{ mode: 'register' }} className="btn-accent" onClick={() => setOpen(false)}>{t('register')}</Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      {toast && (
        <div role="status" aria-live="polite" className="fixed inset-x-0 top-20 z-30 flex justify-center px-4">
          <div className={`flex max-w-md items-start gap-3 rounded-lg px-4 py-3 text-sm font-bold shadow-lg ${toast.kind === 'ok' ? 'bg-leaf-700 text-white' : 'bg-red-700 text-white'}`}>
            <span>{toast.text}</span>
            <button type="button" onClick={dismissToast} aria-label="Close"><X size={16} /></button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>

      <footer className="border-t border-ink-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 text-sm text-ink-800">
          <p className="font-bold">{t('tagline')}</p>
          <p className="mt-1">{t('footer_note')}</p>
        </div>
      </footer>
    </div>
  )
}
