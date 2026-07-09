import { ArrowRight, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'
import Reveal from '../ui/Reveal'

export default function MobileTeaser() {
  return (
    <section className="border-t border-ink-800/60 py-20 sm:py-28" id="mobile">
      <div className="container-page grid items-center gap-10 lg:grid-cols-[1fr_auto] lg:gap-16">
        <div>
          <Reveal>
            <span className="kicker">Coming soon</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">
              Intents Studio, in your pocket.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-400">
              Same local-first agent, same non-custodial wallet, built on QVAC's on-device
              mobile runtime. Join the waitlist to hear the moment it's ready.
            </p>
          </Reveal>
          <Reveal delay={0.16}>
            <Link to="/mobile" className="btn-primary mt-7 inline-flex cursor-pointer">
              Join the waitlist
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="mx-auto flex h-56 w-40 items-center justify-center rounded-[2rem] border border-ink-700/70 bg-ink-900/50 shadow-panel sm:h-64 sm:w-48">
            <Smartphone className="h-12 w-12 text-ink-600" strokeWidth={1.25} />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
