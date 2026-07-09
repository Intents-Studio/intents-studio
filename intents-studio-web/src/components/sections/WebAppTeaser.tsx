import { Globe } from 'lucide-react'
import Reveal from '../ui/Reveal'

/**
 * Placeholder only — the web app itself is a separate, later effort. This
 * section exists so the site has a home for it once there's real content
 * (see docs/architecture/landing-page/OPEN_QUESTIONS.md in the main repo).
 */
export default function WebAppTeaser() {
  return (
    <section className="border-t border-ink-800/60 py-14" id="web-app">
      <div className="container-page">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-ink-800 px-6 py-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <Globe className="h-5 w-5 flex-shrink-0 text-ink-500" />
              <p className="text-sm text-ink-400">
                <span className="font-medium text-ink-200">A browser-based Studio is planned.</span>{' '}
                No install, run models a peer is sharing, right from a tab.
              </p>
            </div>
            <span className="flex-shrink-0 rounded-full border border-ink-700 px-3 py-1 text-xs font-medium text-ink-500">
              In planning
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
