import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

type Theme = 'light' | 'dark'
type Locale = 'zh-CN' | 'en-US'

const THEME_KEY = 'wa_theme'
const LOCALE_KEY = 'wa_locale'

function initialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY) as Theme | null
  if (saved) return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function initialLocale(): Locale {
  const saved = localStorage.getItem(LOCALE_KEY) as Locale | null
  if (saved) return saved
  return navigator.language.startsWith('zh') ? 'zh-CN' : 'en-US'
}

export const useSettingsStore = defineStore('settings', () => {
  type View = 'demo' | 'knowledge' | 'about'
  const theme = ref<Theme>(initialTheme())
  const locale = ref<Locale>(initialLocale())
  const activeView = ref<View>('demo')

  function applyTheme() {
    document.documentElement.classList.toggle('dark', theme.value === 'dark')
  }
  applyTheme()

  watch(theme, (v) => {
    localStorage.setItem(THEME_KEY, v)
    applyTheme()
  })
  watch(locale, (v) => {
    localStorage.setItem(LOCALE_KEY, v)
    document.documentElement.lang = v
  }, { immediate: true })

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }
  function toggleLocale() {
    locale.value = locale.value === 'zh-CN' ? 'en-US' : 'zh-CN'
  }

  return { theme, locale, activeView, toggleTheme, toggleLocale }
})
