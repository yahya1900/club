import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react'
import { GlassSelect } from './Glass.jsx'
import { publicMessages } from './translations-public.js'
import { adminMessages } from './translations-admin.js'

const messages = new Map([...publicMessages, ...adminMessages].map(([key, en, ar]) => [key, { en, ar }]))
const languages = { fr: 'Français', en: 'English', ar: 'العربية' }
const LocaleContext = createContext(null)

function storedLanguage() {
  try {
    const value = localStorage.getItem('bde-language')
    return Object.hasOwn(languages, value) ? value : 'fr'
  } catch {
    return 'fr'
  }
}

function translate(language, input, values) {
  const limit = /^Veuillez saisir (\d+) caractères au maximum\.$/.exec(input)
  if (limit) return translate(language, 'Veuillez saisir {count} caractères au maximum.', { count: limit[1] })
  const text = messages.get(input)?.[language] ?? input
  return values ? text.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match) : text
}

export function LocaleProvider({ children }) {
  const [language, setLanguage] = useState(storedLanguage)
  const dir = language === 'ar' ? 'rtl' : 'ltr'
  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = dir
    try { localStorage.setItem('bde-language', language) } catch { /* The page still works without storage. */ }
  }, [language, dir])

  const locale = useMemo(() => {
    const formatter = new Intl.NumberFormat(language === 'ar' ? 'ar-MA' : language)
    return { language, dir, setLanguage, t: (text, values) => translate(language, text, values), number: formatter.format }
  }, [language, dir])

  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  return useContext(LocaleContext)
}

export function LanguageSwitcher() {
  const { t, language, setLanguage } = useLocale()
  return (
    <GlassSelect className="language-select" aria-label={t('Langue du site')} value={language}
      onChange={(event) => setLanguage(event.target.value)}>
      {Object.entries(languages).map(([id, name]) => <option key={id} lang={id} value={id}>{name}</option>)}
    </GlassSelect>
  )
}
