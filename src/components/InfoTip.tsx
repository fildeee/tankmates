import { useEffect, useId, useRef, useState } from 'react'
import { InfoIcon } from './icons'

interface InfoTipProps {
  /** What the tip explains, used for the button's accessible name, e.g. "bioload". */
  term: string
  children: string
}

const TIP_WIDTH = 256
const MARGIN = 12

/** A small "i" button that shows a short explanation on hover, focus or tap. Escape closes it. */
export function InfoTip({ term, children }: InfoTipProps) {
  const id = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)

  const show = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(TIP_WIDTH, window.innerWidth - MARGIN * 2)
    const left = Math.min(
      Math.max(MARGIN, rect.left + rect.width / 2 - width / 2),
      window.innerWidth - width - MARGIN,
    )
    setPosition({ top: rect.bottom + 8, left })
  }
  const hide = () => setPosition(null)

  useEffect(() => {
    if (!position) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', hide, { passive: true, capture: true })
    window.addEventListener('resize', hide)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', hide, { capture: true })
      window.removeEventListener('resize', hide)
    }
  }, [position])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`What is ${term}?`}
        aria-describedby={position ? id : undefined}
        aria-expanded={position != null}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={() => (position ? hide() : show())}
        className="inline-flex size-6 items-center justify-center rounded-full align-middle text-muted hover:text-accent"
      >
        <InfoIcon className="size-4" />
      </button>
      {position && (
        <span
          id={id}
          role="tooltip"
          style={{ top: position.top, left: position.left, maxWidth: `calc(100vw - ${MARGIN * 2}px)` }}
          className="fixed z-50 w-64 rounded-lg bg-ink px-3 py-2 text-sm leading-snug font-normal text-bg shadow-lg"
        >
          {children}
        </span>
      )}
    </>
  )
}
