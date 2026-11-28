import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { translate, type TKey } from '../lib/i18n'
import type { Lang } from '../types'

interface LangCtx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: TKey) => string
}

const Ctx = createContext<LangCtx | null>(null)

function initialLang(): Lang {
  try {
    const stored = localStorage.getItem('lura_lang')
    if (stored === 'en' || stored === 'ta') return stored
  } catch {
    /* storage unavailable */
  }
  return 'en'
}

export function LangProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial ?? initialLang())

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try { localStorage.setItem('lura_lang', l) } catch { /* ignore */ }
  }, [])

  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const value = useMemo<LangCtx>(() => ({ lang, setLang, t: (key) => translate(lang, key) }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useLang(): LangCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useLang must be used inside LangProvider')
  return c
}
