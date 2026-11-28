import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { useLang } from './LangContext'
import * as db from '../lib/db'
import type { ProfileData, ProfileRow, TrackingRow, TrackingStatus } from '../types'

export interface Toast { kind: 'ok' | 'error'; text: string }

interface DataCtx {
  saved: Set<string>
  tracking: TrackingRow[]
  profile: ProfileRow | null
  loading: boolean
  toast: Toast | null
  notify: (kind: Toast['kind'], text: string) => void
  dismissToast: () => void
  toggleSave: (schemeId: string) => Promise<void>
  addTracking: (schemeId: string, status?: TrackingStatus) => Promise<void>
  updateTracking: (id: string, patch: { status?: TrackingStatus; notes?: string | null }) => Promise<boolean>
  removeTracking: (id: string) => Promise<void>
  saveProfile: (fullName: string | null, p: ProfileData) => Promise<boolean>
}

const Ctx = createContext<DataCtx | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { t } = useLang()
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [tracking, setTracking] = useState<TrackingRow[]>([])
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const notify = useCallback((kind: Toast['kind'], text: string) => {
    setToast({ kind, text })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 5000)
  }, [])
  const dismissToast = useCallback(() => setToast(null), [])

  const fail = useCallback((e: unknown) => {
    const msg = e instanceof Error && e.message === 'db_not_configured' ? t('db_not_configured')
      : e && typeof e === 'object' && 'message' in e && typeof (e as { message: unknown }).message === 'string'
        ? (e as { message: string }).message : t('err_generic')
    notify('error', msg)
  }, [notify, t])

  useEffect(() => {
    if (!user) { setSaved(new Set()); setTracking([]); setProfile(null); return }
    let active = true
    setLoading(true)
    Promise.all([db.fetchSaved(), db.fetchTracking(), db.fetchProfile(user.id)])
      .then(([s, tr, p]) => { if (active) { setSaved(new Set(s)); setTracking(tr); setProfile(p) } })
      .catch((e) => { if (active) fail(e) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const value = useMemo<DataCtx>(() => ({
    saved, tracking, profile, loading, toast, notify, dismissToast,
    async toggleSave(schemeId) {
      try {
        if (saved.has(schemeId)) {
          await db.unsaveScheme(schemeId)
          setSaved((prev) => { const n = new Set(prev); n.delete(schemeId); return n })
          notify('ok', t('removed_ok'))
        } else {
          await db.saveScheme(schemeId)
          setSaved((prev) => new Set(prev).add(schemeId))
          notify('ok', t('saved_ok'))
        }
      } catch (e) { fail(e) }
    },
    async addTracking(schemeId, status = 'planning') {
      try {
        const row = await db.addTracking(schemeId, status)
        setTracking((prev) => [row, ...prev])
        notify('ok', t('saved_ok'))
      } catch (e) { fail(e) }
    },
    async updateTracking(id, patch) {
      try {
        const row = await db.updateTracking(id, patch)
        setTracking((prev) => prev.map((r) => (r.id === id ? row : r)))
        return true
      } catch (e) { fail(e); return false }
    },
    async removeTracking(id) {
      try {
        await db.deleteTracking(id)
        setTracking((prev) => prev.filter((r) => r.id !== id))
        notify('ok', t('removed_ok'))
      } catch (e) { fail(e) }
    },
    async saveProfile(fullName, p) {
      if (!user) return false
      try {
        const row = await db.upsertProfile(user.id, fullName, p)
        setProfile(row)
        notify('ok', t('profile_saved'))
        return true
      } catch (e) { fail(e); return false }
    },
  }), [saved, tracking, profile, loading, toast, notify, dismissToast, fail, t, user])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData(): DataCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useData must be used inside DataProvider')
  return c
}
