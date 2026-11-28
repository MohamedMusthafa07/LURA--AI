import { LogIn } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useLang } from '../context/LangContext'

export default function LoginPrompt({ title, text }: { title?: string; text?: string }) {
  const { t } = useLang()
  const location = useLocation()
  return (
    <div className="card mx-auto max-w-xl text-center">
      <h2 className="text-xl">{title ?? t('login_to_continue')}</h2>
      <p className="mt-2 text-ink-800">{text ?? t('login_required')}</p>
      <Link to="/auth" state={{ from: location.pathname }} className="btn-primary mt-4">
        <LogIn size={18} /> {t('login')}
      </Link>
    </div>
  )
}
