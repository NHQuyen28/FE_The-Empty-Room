/**
 * beUI / Arc UI subtle pointer-tracked surface glow.
 * Updates CSS custom properties directly on DOM node (zero Vue re-render cost).
 */
export const usePointerGlow = () => {
  const onPointerMove = (e: MouseEvent) => {
    const el = e.currentTarget as HTMLElement | null
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`)
    el.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`)
  }

  const onPointerLeave = (e: MouseEvent) => {
    const el = e.currentTarget as HTMLElement | null
    if (!el) return
    el.style.setProperty('--mx', '-999px')
    el.style.setProperty('--my', '-999px')
  }

  return {
    onPointerMove,
    onPointerLeave
  }
}

