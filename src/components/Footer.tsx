import { APP_NAME, REPORT_EMAIL } from '../config'

const reportHref = `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(`${APP_NAME}: incorrect fish info`)}&body=${encodeURIComponent(
  'Species:\nWhat is wrong:\nSource (if you have one):\n',
)}`

export function Footer() {
  return (
    <footer className="shrink-0 border-t border-line bg-surface">
      <p className="mx-auto max-w-6xl px-4 py-2 text-xs text-muted">
        <strong className="font-semibold text-ink">Estimates only.</strong> Research every species before buying, and
        understock when in doubt. Species data is still being checked.{' '}
        <a href={reportHref} className="font-medium text-accent underline underline-offset-2 hover:text-accent-strong">
          Report incorrect fish info
        </a>
      </p>
    </footer>
  )
}
