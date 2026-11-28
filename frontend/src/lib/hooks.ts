import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import type { Scheme } from '../types'

export function useAllSchemes() {
  const [schemes, setSchemes] = useState<Scheme[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    api.schemes()
      .then((r) => { if (active) setSchemes(r.schemes) })
      .catch((e: Error) => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [nonce])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { schemes, loading, error, reload }
}
