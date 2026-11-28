import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { api } from '../lib/api'
import type { TKey } from '../lib/i18n'
import { speak, speechRecognitionSupported, speechSynthesisSupported, startListening, stopSpeaking, type Listener } from '../lib/voice'
import type { ChatNotice, ChatSource } from '../types'

interface Msg {
  id: number
  role: 'user' | 'assistant'
  content: string
  sources?: ChatSource[]
  voice?: boolean
  mode?: 'gemini' | 'local'
  notice?: ChatNotice | null
}

export default function Assistant() {
  const { t, lang } = useLang()
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState<string | null>(null)
  const [autoSpeak, setAutoSpeak] = useState(false)
  const [speakingId, setSpeakingId] = useState<number | null>(null)
  const listener = useRef<Listener | null>(null)
  const nextId = useRef(1)
  const bottom = useRef<HTMLDivElement>(null)
  const micOk = speechRecognitionSupported()
  const ttsOk = speechSynthesisSupported()

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, busy])
  useEffect(() => () => { listener.current?.stop(); stopSpeaking() }, [])

  const read = (m: Msg) => {
    if (speakingId === m.id) { stopSpeaking(); setSpeakingId(null); return }
    const r = speak(m.content, lang, () => setSpeakingId(null))
    if (r.ok) { setSpeakingId(m.id); setVoiceNote(null) }
    else setVoiceNote(r.reason === 'no_voice' ? t('speak_no_tamil') : t('speak_unsupported'))
  }

  const send = async (text: string, viaVoice = false) => {
    const message = text.trim()
    if (!message || busy) return
    setError(null)
    setVoiceNote(null)
    const history = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }))
    const userMsg: Msg = { id: nextId.current++, role: 'user', content: message, voice: viaVoice }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setBusy(true)
    try {
      const r = await api.chat(message, lang, history)
      const reply: Msg = { id: nextId.current++, role: 'assistant', content: r.reply, sources: r.sources, mode: r.mode, notice: r.notice }
      setMessages((prev) => [...prev, reply])
      // Voice questions get a spoken answer automatically (the main hackathon flow).
      if (autoSpeak || viaVoice) {
        const s = speak(r.reply, lang, () => setSpeakingId(null))
        if (s.ok) setSpeakingId(reply.id)
        else setVoiceNote(s.reason === 'no_voice' ? t('speak_no_tamil') : t('speak_unsupported'))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('err_generic'))
    } finally {
      setBusy(false)
    }
  }

  const toggleMic = () => {
    if (!micOk) { setVoiceNote(t('voice_unsupported')); return }
    if (listening) { listener.current?.stop(); return }
    setVoiceNote(null)
    stopSpeaking()
    setSpeakingId(null)
    const l = startListening(lang, {
      onResult: (text) => { setInput(''); void send(text, true) },
      onError: (code) => setVoiceNote(code === 'not-allowed' || code === 'service-not-allowed' ? t('voice_denied') : code === 'no-speech' ? t('voice_nospeech') : code === 'network' ? t('voice_network') : t('voice_error')),
      onEnd: () => { setListening(false); listener.current = null },
    })
    if (l) { listener.current = l; setListening(true) }
  }

  const samples: TKey[] = ['sample_1', 'sample_2', 'sample_3']

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl">{t('as_title')}</h1>
      <p className="mt-1 text-ink-800">{t('as_sub')}</p>

      <p className="mt-2 text-sm text-ink-800">{ttsOk ? t('speak_replies_voice') : ''}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
          <input type="checkbox" className="h-4 w-4" checked={autoSpeak} disabled={!ttsOk} onChange={(e) => { setAutoSpeak(e.target.checked); if (!e.target.checked) { stopSpeaking(); setSpeakingId(null) } }} />
          {t('speak_replies')}
        </label>
      </div>
      {!micOk && <p className="mt-3 rounded-lg bg-saffron-50 p-3 text-sm font-bold text-saffron-600" role="note">{t('voice_unsupported')}</p>}
      {!ttsOk && <p className="mt-3 rounded-lg bg-saffron-50 p-3 text-sm font-bold text-saffron-600" role="note">{t('speak_unsupported')}</p>}

      <div className="card mt-4 min-h-[320px] space-y-4" aria-live="polite">
        {messages.length === 0 && (
          <div>
            <p className="text-ink-800">{t('as_empty')}</p>
            <div className="mt-3 flex flex-col gap-2">
              {samples.map((k) => <button key={k} type="button" className="btn-ghost justify-start text-left" onClick={() => void send(t(k))}>{t(k)}</button>)}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'ml-auto max-w-[90%] rounded-xl bg-ink-900 p-3 text-white' : 'mr-auto max-w-[95%] rounded-xl bg-ink-50 p-3'}>
            <p className="mb-1 text-xs font-bold opacity-80">{m.role === 'user' ? (m.voice ? t('heard_voice') : t('you')) : t('lura')}</p>
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.role === 'assistant' && (
              <div className="mt-3 space-y-2">
                {m.mode && <p className="text-xs font-bold text-ink-700">{m.mode === 'gemini' ? t('as_mode_gemini') : t('as_mode_local')}</p>}
                {m.notice && <p className="text-xs text-ink-800">{m.notice.code === 'gemini_not_configured' ? t('notice_no_gemini') : m.notice.message}</p>}
                {m.sources && m.sources.length > 0 && (
                  <div className="text-sm">
                    <p className="font-bold">{t('sources')}</p>
                    <ul className="mt-1 space-y-1">
                      {m.sources.map((s) => (
                        <li key={s.id}><Link className="text-ink-700 underline" to={`/schemes/${s.id}`}>{s.name}</Link></li>
                      ))}
                    </ul>
                  </div>
                )}
                {ttsOk && (
                  <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={() => read(m)}>
                    {speakingId === m.id ? <VolumeX size={16} /> : <Volume2 size={16} />}{speakingId === m.id ? t('stop_listen') : t('listen')}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {busy && <p className="text-sm font-bold text-ink-700">{t('as_thinking')}</p>}
        <div ref={bottom} />
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="font-bold text-red-800">{t('as_error_title')}</p>
          <p className="mt-1 text-sm text-red-800">{error}</p>
        </div>
      )}
      {voiceNote && <p role="status" className="mt-3 rounded-lg bg-saffron-50 p-3 text-sm font-bold text-saffron-600">{voiceNote}</p>}

      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(input) }}>
        <label htmlFor="chat-input" className="sr-only">{t('as_placeholder')}</label>
        <input id="chat-input" className="field flex-1 !py-3" value={input} onChange={(e) => setInput(e.target.value)} placeholder={listening ? t('listening') : t('as_placeholder')} maxLength={1000} />
        <button type="button" className={listening ? 'btn-danger' : 'btn-ghost'} onClick={toggleMic} aria-pressed={listening} aria-label={listening ? t('mic_stop') : t('mic_start')}>
          {listening ? <MicOff size={18} /> : <Mic size={18} />}<span className="hidden sm:inline">{listening ? t('mic_stop') : t('mic_start')}</span>
        </button>
        <button type="submit" className="btn-primary" disabled={busy || !input.trim()}><Send size={18} /><span className="hidden sm:inline">{t('send')}</span></button>
      </form>
    </div>
  )
}
