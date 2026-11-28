import { useLang } from '../context/LangContext'
import type { TKey } from '../lib/i18n'
import type { TrackingStatus } from '../types'

const STYLES: Record<TrackingStatus, string> = {
  planning: 'bg-ink-50 text-ink-800',
  preparing: 'bg-saffron-100 text-saffron-600',
  submitted: 'bg-blue-100 text-blue-800',
  review: 'bg-violet-100 text-violet-800',
  approved: 'bg-leaf-100 text-leaf-700',
  rejected: 'bg-red-100 text-red-800',
}

export default function StatusBadge({ status }: { status: TrackingStatus }) {
  const { t } = useLang()
  return <span className={`chip ${STYLES[status]}`}>{t(`status_${status}` as TKey)}</span>
}
