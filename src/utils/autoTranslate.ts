import { reactive, ref } from 'vue'
import type { Locale } from '../stores/locale'

const STORAGE_KEY = 'ter_auto_translate_cache_v1'
const MAX_CACHE_ENTRIES = 500
const MAX_CHUNK_CHARS = 420
const MAX_CONCURRENT_REQUESTS = 4
const FAILURE_COOLDOWN_MS = 30_000

const VI_DIACRITICS_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i

const HAS_LETTERS_RE = /[a-zA-Zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i
const URL_OR_CODE_RE = /^(https?:\/\/\S+|\/[\w./-]+|[A-Z0-9_-]{2,}|v?\d+(?:\.\d+)+|#?\d+)$/

const SKIP_HTML_TAGS = new Set(['CODE', 'PRE', 'SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT'])

export interface TranslateOptions {
  /** Allow translating single-word English strings into Vietnamese (disabled by default to keep proper names like "Kane" / "Vanguard" intact). */
  allowSingleWordEnToVi?: boolean
}

// Reactive cache so any Vue computed() automatically re-evaluates when translations arrive
const translationCache = reactive<Record<string, string>>({})
const translatingKeys = reactive<Record<string, boolean>>({})
const cacheOrder: string[] = []

const pendingPromises = new Map<string, Promise<string>>()
const failedUntil = new Map<string, number>()

export const activeTranslationCount = ref(0)

// Hydrate cache from localStorage once on startup
const loadCacheFromStorage = () => {
  if (typeof window === 'undefined') return
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      for (const [key, val] of Object.entries(parsed)) {
        if (typeof val === 'string' && val.length > 0) {
          translationCache[key] = val
          cacheOrder.push(key)
        }
      }
    }
  } catch {
    // Ignore corrupted storage
  }
}

let persistTimer: ReturnType<typeof setTimeout> | null = null
const schedulePersistCache = () => {
  if (typeof window === 'undefined') return
  if (persistTimer) return
  persistTimer = setTimeout(() => {
    persistTimer = null
    try {
      while (cacheOrder.length > MAX_CACHE_ENTRIES) {
        const oldest = cacheOrder.shift()
        if (oldest) delete translationCache[oldest]
      }
      const snapshot: Record<string, string> = {}
      for (const k of cacheOrder) {
        if (translationCache[k] !== undefined) {
          snapshot[k] = translationCache[k]
        }
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
    } catch {
      // Ignore quota / private mode errors
    }
  }, 400)
}

const setCachedValue = (key: string, value: string) => {
  const existed = Object.prototype.hasOwnProperty.call(translationCache, key)
  translationCache[key] = value
  if (!existed) {
    cacheOrder.push(key)
  }
  schedulePersistCache()
}

loadCacheFromStorage()

// Dual 32-bit FNV-1a hash for compact, low-collision cache keys
const hashText = (input: string): string => {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i)
    h1 ^= c
    h1 = Math.imul(h1, 0x01000193)
    h2 ^= c
    h2 = Math.imul(h2, 0x85ebca6b)
  }
  return `${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}_${input.length}`
}

const makeTextCacheKey = (text: string, targetLocale: Locale) => `txt:${targetLocale}:${hashText(text)}`
const makeHtmlCacheKey = (html: string, targetLocale: Locale) => `html:${targetLocale}:${hashText(html)}`

export const hasVietnameseDiacritics = (text: string): boolean => VI_DIACRITICS_RE.test(text)

export const needsTranslation = (
  text: string | null | undefined,
  targetLocale: Locale,
  options?: TranslateOptions
): boolean => {
  if (!text) return false
  const trimmed = text.trim()
  if (!trimmed) return false
  if (!HAS_LETTERS_RE.test(trimmed)) return false
  if (URL_OR_CODE_RE.test(trimmed)) return false

  const isViSource = hasVietnameseDiacritics(trimmed)
  if (isViSource) {
    return targetLocale === 'en'
  }

  // No Vietnamese diacritics -> assume English / neutral ASCII
  if (targetLocale === 'en') {
    return false
  }

  // Target is Vietnamese, source has no Vietnamese diacritics:
  // Protect single-word proper names/codenames unless explicitly allowed
  if (!options?.allowSingleWordEnToVi) {
    const words = trimmed.split(/\s+/).filter(w => /[a-zA-Z]/.test(w))
    if (words.length <= 1) return false
  }
  return true
}

// Simple concurrency queue to prevent burst 429 rate-limits
let runningRequests = 0
const requestQueue: Array<() => void> = []

const runWithConcurrency = <T>(task: () => Promise<T>): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const execute = async () => {
      runningRequests++
      try {
        resolve(await task())
      } catch (err) {
        reject(err)
      } finally {
        runningRequests--
        const next = requestQueue.shift()
        if (next) next()
      }
    }

    if (runningRequests < MAX_CONCURRENT_REQUESTS) {
      void execute()
    } else {
      requestQueue.push(execute)
    }
  })
}

interface TextChunk {
  text: string
  separatorBefore: string
}

const chunkPlainText = (text: string, maxChars = MAX_CHUNK_CHARS): TextChunk[] => {
  if (text.length <= maxChars) return [{ text, separatorBefore: '' }]

  const chunks: TextChunk[] = []
  const lines = text.split('\n')
  let buffer = ''
  let pendingSep = ''

  const pushChunk = (value: string, sep: string) => {
    chunks.push({ text: value, separatorBefore: chunks.length === 0 ? '' : sep })
  }

  const flushBuffer = () => {
    if (buffer) {
      pushChunk(buffer, pendingSep)
      buffer = ''
      pendingSep = ''
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineSep = i === 0 ? '' : '\n'

    if (line.length > maxChars) {
      flushBuffer()
      const sentences = line.split(/(?<=[.!?。])\s+/)
      let sentBuf = ''
      let sentSep = lineSep
      for (let s = 0; s < sentences.length; s++) {
        const sentence = sentences[s]
        if (sentence.length > maxChars) {
          if (sentBuf) {
            pushChunk(sentBuf, sentSep)
            sentBuf = ''
            sentSep = ' '
          }
          const words = sentence.split(/\s+/)
          let wordBuf = ''
          let wordSep = sentSep
          for (const word of words) {
            const candidate = wordBuf ? `${wordBuf} ${word}` : word
            if (candidate.length > maxChars && wordBuf) {
              pushChunk(wordBuf, wordSep)
              wordBuf = word
              wordSep = ' '
            } else {
              wordBuf = candidate
            }
          }
          if (wordBuf) {
            pushChunk(wordBuf, wordSep)
            sentSep = ' '
          }
        } else {
          const candidate = sentBuf ? `${sentBuf} ${sentence}` : sentence
          if (candidate.length > maxChars && sentBuf) {
            pushChunk(sentBuf, sentSep)
            sentBuf = sentence
            sentSep = ' '
          } else {
            sentBuf = candidate
          }
        }
      }
      if (sentBuf) pushChunk(sentBuf, sentSep)
      continue
    }

    if (!buffer) {
      buffer = line
      pendingSep = lineSep
    } else {
      const candidate = `${buffer}\n${line}`
      if (candidate.length > maxChars) {
        flushBuffer()
        buffer = line
        pendingSep = '\n'
      } else {
        buffer = candidate
      }
    }
  }

  flushBuffer()
  return chunks.length > 0 ? chunks : [{ text, separatorBefore: '' }]
}

const fetchGoogleTranslate = async (chunk: string, targetLocale: Locale): Promise<string | null> => {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLocale}&dt=t&q=${encodeURIComponent(chunk)}`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null
  const translated = data[0]
    .map((segment: unknown) => (Array.isArray(segment) ? String(segment[0] ?? '') : ''))
    .join('')
  return translated || null
}

const fetchMyMemoryTranslate = async (chunk: string, targetLocale: Locale): Promise<string | null> => {
  const sourceLang: Locale = hasVietnameseDiacritics(chunk) ? 'vi' : 'en'
  if (sourceLang === targetLocale) return chunk
  const url =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${sourceLang}|${targetLocale}`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  const translated = data?.responseData?.translatedText
  if (
    typeof translated !== 'string' ||
    !translated.trim() ||
    translated.includes('MYMEMORY WARNING')
  ) {
    return null
  }
  return translated
}

const translateChunk = async (chunk: string, targetLocale: Locale): Promise<string> => {
  return runWithConcurrency(async () => {
    try {
      const primary = await fetchGoogleTranslate(chunk, targetLocale)
      if (primary) return primary
    } catch {
      // Fallback below
    }

    try {
      const fallback = await fetchMyMemoryTranslate(chunk, targetLocale)
      if (fallback) return fallback
    } catch {
      // Fall through to error
    }

    throw new Error('Translation providers unavailable')
  })
}

export const translateTextAsync = async (
  text: string,
  targetLocale: Locale,
  options?: TranslateOptions
): Promise<string> => {
  if (!needsTranslation(text, targetLocale, options)) {
    return text
  }

  const key = makeTextCacheKey(text, targetLocale)
  if (translationCache[key] !== undefined) {
    return translationCache[key]
  }

  const blockedUntil = failedUntil.get(key)
  if (blockedUntil && Date.now() < blockedUntil) {
    return text
  }

  const existingPromise = pendingPromises.get(key)
  if (existingPromise) {
    return existingPromise
  }

  const promise = (async () => {
    translatingKeys[key] = true
    activeTranslationCount.value++
    try {
      const chunks = chunkPlainText(text)
      const translatedChunks = await Promise.all(chunks.map(c => translateChunk(c.text, targetLocale)))
      const result = chunks
        .map((c, idx) => `${c.separatorBefore}${translatedChunks[idx] ?? c.text}`)
        .join('')
      setCachedValue(key, result)
      return result
    } catch {
      failedUntil.set(key, Date.now() + FAILURE_COOLDOWN_MS)
      return text
    } finally {
      delete translatingKeys[key]
      activeTranslationCount.value = Math.max(0, activeTranslationCount.value - 1)
      pendingPromises.delete(key)
    }
  })()

  pendingPromises.set(key, promise)
  return promise
}

/**
 * Reactive synchronous getter safe to call inside Vue `computed()`.
 * Returns cached translation immediately if available; otherwise schedules background translation
 * and automatically updates the computed output once complete.
 */
export const getTranslatedText = (
  text: string | null | undefined,
  targetLocale: Locale,
  options?: TranslateOptions
): string => {
  if (!text) return ''
  if (!needsTranslation(text, targetLocale, options)) {
    return text
  }

  const key = makeTextCacheKey(text, targetLocale)
  const cached = translationCache[key]
  if (cached !== undefined) {
    return cached
  }

  const blockedUntil = failedUntil.get(key)
  if (!pendingPromises.has(key) && (!blockedUntil || Date.now() >= blockedUntil)) {
    // Schedule outside synchronous computed evaluation
    queueMicrotask(() => {
      void translateTextAsync(text, targetLocale, options)
    })
  }

  return text
}

/**
 * Translates rendered HTML (e.g. from marked.parse) by walking DOM Text nodes & img[alt],
 * keeping all tags, links, image URLs, and code blocks 100% intact.
 */
export const translateHtmlAsync = async (html: string, targetLocale: Locale): Promise<string> => {
  if (!html || typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return html
  }

  const key = makeHtmlCacheKey(html, targetLocale)
  if (translationCache[key] !== undefined) {
    return translationCache[key]
  }

  const blockedUntil = failedUntil.get(key)
  if (blockedUntil && Date.now() < blockedUntil) {
    return html
  }

  const existingPromise = pendingPromises.get(key)
  if (existingPromise) {
    return existingPromise
  }

  const promise = (async () => {
    translatingKeys[key] = true
    activeTranslationCount.value++
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(html, 'text/html')

      interface TextTarget {
        node: Text
        leading: string
        core: string
        trailing: string
      }

      const textTargets: TextTarget[] = []
      const imgTargets: Array<{ el: HTMLImageElement; alt: string }> = []
      const uniqueCores = new Set<string>()

      const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT)
      let currentNode = walker.nextNode()
      while (currentNode) {
        const parentEl = currentNode.parentElement
        const shouldSkip =
          parentEl &&
          (SKIP_HTML_TAGS.has(parentEl.tagName) ||
            Boolean(parentEl.closest('code, pre, script, style, svg, noscript')))
        if (!shouldSkip) {
          const raw = currentNode.nodeValue || ''
          const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/)
          if (match) {
            const [, leading, core, trailing] = match
            if (core && needsTranslation(core, targetLocale, { allowSingleWordEnToVi: true })) {
              textTargets.push({
                node: currentNode as Text,
                leading,
                core,
                trailing
              })
              uniqueCores.add(core)
            }
          }
        }
        currentNode = walker.nextNode()
      }

      doc.body.querySelectorAll('img[alt]').forEach((img) => {
        const el = img as HTMLImageElement
        const alt = el.getAttribute('alt')?.trim() || ''
        if (alt && needsTranslation(alt, targetLocale, { allowSingleWordEnToVi: true })) {
          imgTargets.push({ el, alt })
          uniqueCores.add(alt)
        }
      })

      if (uniqueCores.size === 0) {
        setCachedValue(key, html)
        return html
      }

      const translatedMap = new Map<string, string>()
      const coreList = Array.from(uniqueCores)
      const results = await Promise.all(
        coreList.map((core) => translateTextAsync(core, targetLocale, { allowSingleWordEnToVi: true }))
      )
      coreList.forEach((core, idx) => {
        translatedMap.set(core, results[idx] ?? core)
      })

      for (const target of textTargets) {
        const translated = translatedMap.get(target.core)
        if (translated) {
          target.node.nodeValue = `${target.leading}${translated}${target.trailing}`
        }
      }

      for (const target of imgTargets) {
        const translated = translatedMap.get(target.alt)
        if (translated) {
          target.el.setAttribute('alt', translated)
        }
      }

      const finalHtml = doc.body.innerHTML
      setCachedValue(key, finalHtml)
      return finalHtml
    } catch {
      failedUntil.set(key, Date.now() + FAILURE_COOLDOWN_MS)
      return html
    } finally {
      delete translatingKeys[key]
      activeTranslationCount.value = Math.max(0, activeTranslationCount.value - 1)
      pendingPromises.delete(key)
    }
  })()

  pendingPromises.set(key, promise)
  return promise
}

/**
 * Reactive synchronous getter for translated HTML safe to call inside Vue `computed()`.
 */
export const getTranslatedHtml = (html: string | null | undefined, targetLocale: Locale): string => {
  if (!html) return ''

  const key = makeHtmlCacheKey(html, targetLocale)
  const cached = translationCache[key]
  if (cached !== undefined) {
    return cached
  }

  // Fast skip if HTML plain text clearly doesn't need translation
  const plainText = html.replace(/<[^>]+>/g, ' ')
  if (!needsTranslation(plainText, targetLocale, { allowSingleWordEnToVi: true })) {
    return html
  }

  const blockedUntil = failedUntil.get(key)
  if (!pendingPromises.has(key) && (!blockedUntil || Date.now() >= blockedUntil)) {
    queueMicrotask(() => {
      void translateHtmlAsync(html, targetLocale)
    })
  }

  return html
}

export const isHtmlTranslating = (html: string | null | undefined, targetLocale: Locale): boolean => {
  if (!html) return false
  return Boolean(translatingKeys[makeHtmlCacheKey(html, targetLocale)])
}

export const isTextTranslating = (text: string | null | undefined, targetLocale: Locale): boolean => {
  if (!text) return false
  return Boolean(translatingKeys[makeTextCacheKey(text, targetLocale)])
}
