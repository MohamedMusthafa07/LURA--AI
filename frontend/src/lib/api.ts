import type { ChatResponse, EligibilityResponse, Lang, ProfileData, Scheme } from '../types'

const origin = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''
const BASE = `${origin}/api`

export class ApiError extends Error {
  code: string
  status: number
  constructor(message: string, code = 'error', status = 0) {
    super(message)
    this.code = code
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    })
  } catch {
    throw new ApiError('Cannot reach the LURA backend. Make sure it is running (see README).', 'network')
  }
  let body: unknown = null
  try {
    body = await res.json()
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) {
    const detail = (body as { detail?: unknown } | null)?.detail
    if (detail && typeof detail === 'object' && 'message' in detail) {
      const d = detail as { message: string; code?: string }
      throw new ApiError(d.message, d.code, res.status)
    }
    if (Array.isArray(detail)) throw new ApiError('Some of the values you entered are not valid.', 'validation', res.status)
    throw new ApiError(`Request failed (HTTP ${res.status}).`, 'http', res.status)
  }
  return body as T
}

export interface SchemeQuery { q?: string; category?: string; level?: string }

export const api = {
  schemes(query: SchemeQuery = {}): Promise<{ count: number; dataset_note: string; schemes: Scheme[] }> {
    const p = new URLSearchParams()
    if (query.q) p.set('q', query.q)
    if (query.category) p.set('category', query.category)
    if (query.level) p.set('level', query.level)
    const qs = p.toString()
    return request(`/schemes${qs ? `?${qs}` : ''}`)
  },
  scheme(id: string): Promise<Scheme> {
    return request(`/schemes/${encodeURIComponent(id)}`)
  },
  eligibility(schemeId: string, profile: ProfileData): Promise<EligibilityResponse> {
    return request('/eligibility', { method: 'POST', body: JSON.stringify({ scheme_id: schemeId, profile }) })
  },
  recommend(profile: ProfileData): Promise<{ recommendations: { scheme: Scheme; result: string }[] }> {
    return request('/recommend', { method: 'POST', body: JSON.stringify({ profile }) })
  },
  chat(message: string, language: Lang, history: { role: 'user' | 'assistant'; content: string }[]): Promise<ChatResponse> {
    return request('/chat', { method: 'POST', body: JSON.stringify({ message, language, history }) })
  },
}
