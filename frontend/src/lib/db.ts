import { supabase } from './supabase'
import type { ProfileData, ProfileRow, TrackingRow, TrackingStatus } from '../types'

function client() {
  if (!supabase) throw new Error('db_not_configured')
  return supabase
}

export async function fetchSaved(): Promise<string[]> {
  const { data, error } = await client().from('saved_schemes').select('scheme_id').order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map((r) => r.scheme_id as string)
}

export async function saveScheme(schemeId: string): Promise<void> {
  // user_id defaults to auth.uid() in the database; Row Level Security rejects anything else.
  const { error } = await client().from('saved_schemes').upsert({ scheme_id: schemeId }, { onConflict: 'user_id,scheme_id', ignoreDuplicates: true })
  if (error) throw error
}

export async function unsaveScheme(schemeId: string): Promise<void> {
  const { error } = await client().from('saved_schemes').delete().eq('scheme_id', schemeId)
  if (error) throw error
}

export async function fetchTracking(): Promise<TrackingRow[]> {
  const { data, error } = await client().from('application_tracking').select('*').order('updated_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as TrackingRow[]
}

export async function addTracking(schemeId: string, status: TrackingStatus): Promise<TrackingRow> {
  const { data, error } = await client().from('application_tracking').insert({ scheme_id: schemeId, status }).select().single()
  if (error) throw error
  return data as TrackingRow
}

export async function updateTracking(id: string, patch: { status?: TrackingStatus; notes?: string | null }): Promise<TrackingRow> {
  const { data, error } = await client().from('application_tracking').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data as TrackingRow
}

export async function deleteTracking(id: string): Promise<void> {
  const { error } = await client().from('application_tracking').delete().eq('id', id)
  if (error) throw error
}

export async function fetchProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await client().from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return (data as ProfileRow | null) ?? null
}

export async function upsertProfile(userId: string, fullName: string | null, p: ProfileData): Promise<ProfileRow> {
  const { data, error } = await client().from('profiles').upsert({ id: userId, full_name: fullName, ...p }, { onConflict: 'id' }).select().single()
  if (error) throw error
  return data as ProfileRow
}
