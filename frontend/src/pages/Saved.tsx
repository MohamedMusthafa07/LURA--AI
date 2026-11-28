import { Link } from 'react-router-dom'
import LoginPrompt from '../components/LoginPrompt'
import SchemeCard from '../components/SchemeCard'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useLang } from '../context/LangContext'
import { useAllSchemes } from '../lib/hooks'

export default function Saved() {
  const { t } = useLang()
  const { user, loading: authLoading } = useAuth()
  const { saved, loading } = useData()
  const { schemes, loading: sLoading, error, reload } = useAllSchemes()

  if (authLoading) return <p>{t('loading')}</p>
  if (!user) return <LoginPrompt title={t('saved_title')} text={t('login_to_save')} />

  const items = schemes.filter((s) => saved.has(s.id))

  return (
    <div>
      <h1 className="text-3xl">{t('saved_title')}</h1>
      {(loading || sLoading) && <p className="mt-4">{t('loading')}</p>}
      {error && (
        <div role="alert" className="card mt-4 border-red-200 bg-red-50">
          <p className="font-bold text-red-800">{error}</p>
          <button type="button" className="btn-ghost mt-3" onClick={reload}>{t('retry')}</button>
        </div>
      )}
      {!loading && !sLoading && !error && items.length === 0 && (
        <div className="card mt-6 text-center">
          <p className="text-lg font-bold">{t('saved_empty')}</p>
          <p className="mt-1 text-ink-800">{t('saved_empty_hint')}</p>
          <Link to="/schemes" className="btn-primary mt-4">{t('nav_schemes')}</Link>
        </div>
      )}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((s) => <SchemeCard key={s.id} scheme={s} />)}
      </div>
    </div>
  )
}
