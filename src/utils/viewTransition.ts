/**
 * Transitions.dev-inspired View Transitions API wrapper for Vue 3.
 * Gracefully falls back on unsupported browsers and respects prefers-reduced-motion.
 */

interface ViewTransitionLike {
  finished: Promise<void>
  ready: Promise<void>
  updateCallbackDone: Promise<void>
  skipTransition: () => void
}

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => ViewTransitionLike
}

export const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const supportsViewTransitions = (): boolean => {
  if (typeof document === 'undefined') return false
  return typeof (document as DocumentWithVT).startViewTransition === 'function'
}

export const runViewTransition = (updateFn: () => void | Promise<void>): void => {
  if (!supportsViewTransitions() || prefersReducedMotion()) {
    void updateFn()
    return
  }

  try {
    const doc = document as DocumentWithVT
    doc.startViewTransition?.(() => updateFn())
  } catch {
    void updateFn()
  }
}

