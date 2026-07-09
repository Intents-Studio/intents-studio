import { Link } from 'react-router-dom'
import DownloadButton from '../ui/DownloadButton'
import Reveal from '../ui/Reveal'
import { latestRelease } from '@/lib/releases'

export default function DownloadTeaser() {
  return (
    <section className="border-t border-ink-800/60 py-20 sm:py-28" id="download">
      <div className="container-page">
        <Reveal>
          <div className="card relative overflow-hidden px-6 py-14 text-center sm:px-14">
            <div className="pointer-events-none absolute inset-0 bg-brand-radial opacity-60" />
            <div className="relative">
              <span className="kicker">Get started</span>
              <h2 className="mx-auto mt-3 max-w-xl text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">
                Run it on your own machine. Today.
              </h2>
              <p className="mx-auto mt-4 max-w-md text-base text-ink-400">
                macOS, Windows, and Linux. Version {latestRelease.version}.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <DownloadButton />
                <Link to="/download" className="btn-ghost cursor-pointer">
                  All platforms and checksums
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
