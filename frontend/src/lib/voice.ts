// Thin wrappers around the browser Web Speech API. Support varies by browser and device,
// so every function reports honestly when something is unavailable.
import type { Lang } from '../types'

/* eslint-disable @typescript-eslint/no-explicit-any */
function recognitionCtor(): any {
  if (typeof window === 'undefined') return null
  const w = window as any
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

export const speechRecognitionSupported = (): boolean => recognitionCtor() !== null
export const speechSynthesisSupported = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window

const LOCALE: Record<Lang, string> = { en: 'en-IN', ta: 'ta-IN' }

export interface Listener { stop: () => void }

export function startListening(
  lang: Lang,
  handlers: { onResult: (text: string) => void; onError: (code: string) => void; onEnd: () => void },
): Listener | null {
  const Ctor = recognitionCtor()
  if (!Ctor) return null
  const rec = new Ctor()
  rec.lang = LOCALE[lang]
  rec.interimResults = false
  rec.maxAlternatives = 1
  rec.onresult = (e: any) => {
    const text = e.results?.[0]?.[0]?.transcript
    if (text) handlers.onResult(String(text))
  }
  rec.onerror = (e: any) => handlers.onError(String(e?.error || 'unknown'))
  rec.onend = () => handlers.onEnd()
  try {
    rec.start()
  } catch {
    handlers.onError('start-failed')
    return null
  }
  return { stop: () => { try { rec.stop() } catch { /* already stopped */ } } }
}

export type SpeakResult = { ok: true } | { ok: false; reason: 'unsupported' | 'no_voice' }

export function speak(text: string, lang: Lang, onEnd?: () => void): SpeakResult {
  if (!speechSynthesisSupported()) return { ok: false, reason: 'unsupported' }
  const synth = window.speechSynthesis
  text = cleanForSpeech(text)
  const voices = synth.getVoices()
  const prefix = lang === 'ta' ? 'ta' : 'en'
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
  // Voices load asynchronously in some browsers; only report "no voice" when the list is loaded.
  if (!voice && voices.length > 0 && lang === 'ta') return { ok: false, reason: 'no_voice' }
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = LOCALE[lang]
  if (voice) u.voice = voice
  u.onend = () => onEnd?.()
  u.onerror = () => onEnd?.()
  synth.speak(u)
  return { ok: true }
}

export function stopSpeaking(): void {
  if (speechSynthesisSupported()) window.speechSynthesis.cancel()
}

/** Prepare text for speech: drop links and markdown symbols so the voice reads only words. */
export function cleanForSpeech(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*#_`>]/g, '')
    .replace(/\s*\n\s*/g, '. ')
    .replace(/\.\s*\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim()
}
