import { Bookmark, BookmarkCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CATEGORIES } from '../constants'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useLang } from '../context/LangContext'
import type { TKey } from '../lib/i18n'
import type { Scheme } from '../types'

export function categoryLabel(t: (k: TKey) => string, category: string): string {
  const c = CATEGORIES.find((x) => x.value === category)
  return c ? t(c.key as TKey) : category
}

interface Props {
  scheme: Scheme
  tag?: { text: string; tone: 'good' | 'neutral' }
}

export default function SchemeCard({ scheme, tag }: Props) {
  const { t } = useLang()
  const { user } = useAuth()
  const { saved, toggleSave, notify } = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const isSaved = saved.has(scheme.id)

  const onSave = () => {
    if (!user) {
      notify('error', t('login_to_save'))
      navigate('/auth', { state: { from: location.pathname + location.search } })
      return
    }
    void toggleSave(scheme.id)
  }

  return (
    <article className="card flex h-full flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="chip bg-ink-50 text-ink-800">{categoryLabel(t, scheme.category)}</span>
        <span className={`chip ${scheme.level === 'Central' ? 'bg-saffron-100 text-saffron-600' : 'bg-leaf-100 text-leaf-700'}`}>
          {scheme.level === 'Central' ? t('level_central') : `${t('level_state')}: ${scheme.state}`}
        </span>
        {tag && <span className={`chip ${tag.tone === 'good' ? 'bg-leaf-600 text-white' : 'bg-ink-100 text-ink-800'}`}>{tag.text}</span>}
      </div>
      <h3 className="text-lg leading-snug">{scheme.name}</h3>
      <p className="mt-2 flex-1 text-sm text-ink-800">{scheme.description}</p>
      <p className="mt-3 text-sm font-bold text-leaf-700">{scheme.benefits[0]}</p>
      <div className="mt-4 flex gap-2">
        <Link to={`/schemes/${scheme.id}`} className="btn-primary flex-1">{t('view_details')}</Link>
        <button type="button" onClick={onSave} className="btn-ghost" aria-pressed={isSaved} aria-label={isSaved ? t('unsave') : t('save')}>
          {isSaved ? <BookmarkCheck size={18} className="text-leaf-600" /> : <Bookmark size={18} />}
          <span className="hidden sm:inline">{isSaved ? t('saved') : t('save')}</span>
        </button>
      </div>
    </article>
  )
}
