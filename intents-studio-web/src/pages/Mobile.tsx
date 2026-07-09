import { type FormEvent, useState } from 'react'
import { Check, Cpu, Smartphone, Wallet } from 'lucide-react'
import Reveal from '@/components/ui/Reveal'

const SAME = [
  { icon: Cpu, text: 'On-device inference, no cloud round-trip for your prompts' },
  { icon: Wallet, text: 'The same non-custodial wallet, same explicit-approval flow' },
]

const FAQ = [
  {
    q: 'Will it need my seed phrase?',
    a: 'You can import an existing wallet or create a new one on-device, same as desktop. Your keys never leave your phone.',
  },
  {
    q: 'iOS and Android, both?',
    a: "That's the plan. Which ships first depends on how QVAC's mobile runtime matures on each platform.",
  },
  {
    q: 'When is it out?',
    a: "No date yet, that's what the waitlist is for. We'll email the list first, before any public announcement.",
  },
]

export default function Mobile() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    setError('')
    // No backend wired yet — see docs/architecture/landing-page/BUILD_PHASES.md (Phase 5)
    // in the main repo for the intended Formspree/serverless wiring.
    setSubmitted(true)
  }

  return (
    <div className="container-page py-16 sm:py-24">
      <div className="grid gap-12 lg:grid-cols-[1fr_auto] lg:gap-16">
        <div>
          <Reveal>
            <span className="kicker">Coming soon</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink-50 sm:text-5xl">
              Intents Studio, in your pocket.
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-400">
              A mobile client built on QVAC's on-device runtime. Same local-first agent, same
              wallet, sized for a phone.
            </p>
          </Reveal>

          <Reveal delay={0.16}>
            <div className="mt-8 space-y-3">
              {SAME.map((item) => (
                <div key={item.text} className="flex items-center gap-3 text-sm text-ink-300">
                  <item.icon className="h-4 w-4 flex-shrink-0 text-brand-400" />
                  {item.text}
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.22}>
            {submitted ? (
              <div className="mt-8 flex max-w-sm items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5 text-sm font-medium text-emerald-300">
                <Check className="h-4 w-4 flex-shrink-0" />
                You're on the list. We'll email you first.
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="mt-8 max-w-sm">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full flex-1 rounded-full border border-ink-700 bg-ink-900/70 px-4 py-2.5 text-sm text-ink-100 placeholder:text-ink-600 focus:border-brand-500/60"
                  />
                  <button type="submit" className="btn-primary cursor-pointer whitespace-nowrap">
                    Notify me
                  </button>
                </div>
                {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
                <p className="mt-2.5 text-xs text-ink-600">No spam. One email, when it's ready.</p>
              </form>
            )}
          </Reveal>
        </div>

        <Reveal delay={0.1} className="flex items-center justify-center">
          <div className="flex h-72 w-52 items-center justify-center rounded-[2.25rem] border border-ink-700/70 bg-ink-900/50 shadow-panel sm:h-80 sm:w-56">
            <Smartphone className="h-14 w-14 text-ink-600" strokeWidth={1.1} />
          </div>
        </Reveal>
      </div>

      <div className="mt-24 max-w-2xl border-t border-ink-800/60 pt-14">
        <Reveal>
          <h2 className="text-2xl font-semibold text-ink-50">Questions</h2>
        </Reveal>
        <div className="mt-8 space-y-8">
          {FAQ.map((item, i) => (
            <Reveal key={item.q} delay={i * 0.06}>
              <div>
                <p className="text-sm font-semibold text-ink-100">{item.q}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-400">{item.a}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  )
}
