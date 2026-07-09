import { Code2, KeyRound, ScrollText, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import Reveal from '../ui/Reveal'

const ITEMS = [
  {
    icon: KeyRound,
    title: 'Non-custodial',
    body: 'Your keys are generated and stored on your device. We never see them and cannot recover them.',
  },
  {
    icon: ShieldCheck,
    title: 'Approval required',
    body: 'Every swap and every signature is shown to you before it happens. Nothing is automatic.',
  },
  {
    icon: Code2,
    title: 'Open source',
    body: 'The full source is public. Read it, audit it, or build it yourself.',
  },
  {
    icon: ScrollText,
    title: 'Checksummed downloads',
    body: 'Every installer ships a SHA-256 hash so you can verify what you ran.',
  },
]

export default function Security() {
  return (
    <section className="border-t border-ink-800/60 py-20 sm:py-28" id="security">
      <div className="container-page">
        <Reveal className="max-w-2xl">
          <span className="kicker">Security and trust</span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">
            It touches your wallet. Here's exactly how.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-8 sm:grid-cols-2">
          {ITEMS.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.06}>
              <div className="flex gap-4">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-ink-700/70 bg-ink-900/60">
                  <item.icon className="h-[18px] w-[18px] text-brand-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink-100">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-400">{item.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.3}>
          <p className="mt-10 text-sm leading-relaxed text-ink-500">
            The Windows build isn't code-signed yet, so you'll see a SmartScreen warning on
            first run. That's expected for a project this early, not a sign anything is
            wrong.{' '}
            <Link to="/download#install-help" className="cursor-pointer font-medium text-brand-400 hover:underline">
              See exactly what to click.
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  )
}
