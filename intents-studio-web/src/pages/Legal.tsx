import type { ReactNode } from 'react'
import Reveal from '@/components/ui/Reveal'

export function Privacy() {
  return (
    <LegalPage title="Privacy">
      <p>
        Intents Studio the desktop app is local-first: your models, your keys, and your
        chat history stay on your device. We don't operate a backend that receives them.
      </p>
      <p>
        This website collects only what you give it directly: an email address if you join
        the mobile waitlist, and anonymized page-view analytics. We don't sell or share
        either.
      </p>
      <p className="text-ink-500">
        This is a placeholder pending real legal review, see
        docs/architecture/landing-page/BUILD_PHASES.md (Phase 6) in the main repo.
      </p>
    </LegalPage>
  )
}

export function Terms() {
  return (
    <LegalPage title="Terms">
      <p>
        Intents Studio is provided as-is, without warranty. You're responsible for any
        transaction you approve through the wallet, we cannot reverse or recover it.
      </p>
      <p>
        The source is open. You're free to read it, audit it, or build it yourself under
        its license.
      </p>
      <p className="text-ink-500">
        This is a placeholder pending real legal review, see
        docs/architecture/landing-page/BUILD_PHASES.md (Phase 6) in the main repo.
      </p>
    </LegalPage>
  )
}

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="container-page max-w-2xl py-16 sm:py-24">
      <Reveal>
        <h1 className="text-4xl font-semibold tracking-tight text-ink-50">{title}</h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-ink-400">{children}</div>
      </Reveal>
    </div>
  )
}
