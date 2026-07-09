import { ArrowRight, Github } from 'lucide-react'
import { Link } from 'react-router-dom'
import HeroVisual from '../hero/HeroVisual'
import DownloadButton from '../ui/DownloadButton'
import Reveal from '../ui/Reveal'

const TRUST_STRIP = ['Open source', 'No account required', 'Runs offline', 'Non-custodial']

export default function Hero() {
  return (
    <section className="relative overflow-hidden pt-16 sm:pt-20">
      <div className="pointer-events-none absolute inset-0 bg-brand-radial opacity-70" />

      <div className="container-page relative grid items-center gap-10 pb-16 lg:grid-cols-[1.05fr_1fr] lg:gap-4 lg:pb-24">
        <div>
          <Reveal>
            <span className="kicker">Local-first AI studio</span>
          </Reveal>

          <Reveal delay={0.06}>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-ink-50 sm:text-5xl lg:text-[3.4rem]">
              The AI studio that runs on your machine.{' '}
              <span className="text-gradient">And, when it needs to, someone else's.</span>
            </h1>
          </Reveal>

          <Reveal delay={0.12}>
            <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink-300">
              Load and run models on your own hardware. Borrow compute from a peer-to-peer
              network the moment your laptop isn't enough. Sign and execute real on-chain
              intents with a wallet that never leaves your machine.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <DownloadButton />
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="btn-ghost cursor-pointer"
              >
                <Github className="h-4 w-4" />
                View on GitHub
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2">
              {TRUST_STRIP.map((item) => (
                <span key={item} className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
                  <span className="h-1 w-1 rounded-full bg-brand-400" />
                  {item}
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="relative h-[340px] sm:h-[420px] lg:h-[520px]">
          <HeroVisual />
        </div>
      </div>

      <div className="container-page pb-16">
        <Reveal>
          <Link
            to="/mobile"
            className="group flex cursor-pointer items-center justify-between rounded-2xl border border-ink-800/80 bg-ink-900/40 px-5 py-4 text-sm text-ink-300 transition-colors duration-200 hover:border-brand-500/40 hover:bg-ink-900/70"
          >
            <span>
              <span className="font-medium text-ink-100">Intents Studio for mobile:</span> join the
              waitlist for the on-device app.
            </span>
            <ArrowRight className="h-4 w-4 flex-shrink-0 text-ink-500 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand-400" />
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
