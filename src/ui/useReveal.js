import { useEffect } from 'react'

// Premium pass (Raad 2026-12-12): sections of the sales pages (.home-premium) fade in softly as they scroll into
// view. Elements marked .reveal are observed, and so is every top-level section that starts below the first
// screen. Off for reduced motion.
export function useReveal() {
  useEffect(() => {
    const root = document.querySelector('.home-premium')
    if (!root) return
    const below = [...root.querySelectorAll(':scope > section.section')].filter((el) => !el.classList.contains('reveal') && el.getBoundingClientRect().top > window.innerHeight)
    below.forEach((el) => el.classList.add('reveal'))
    const els = [...root.querySelectorAll('.reveal')]
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('shown'))
      return
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}
