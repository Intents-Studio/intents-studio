import { Coins, Radio, ShieldOff } from 'lucide-react'
import Reveal from '../ui/Reveal'
import RouteDiagram from './RouteDiagram'

const POINTS = [
  {
    icon: Radio,
    title: 'No central server',
    body: 'Providers announce themselves on a DHT. Nothing to sign up for, nothing to go down.',
  },
  {
    icon: Coins,
    title: 'Pay per token',
    body: 'A micro-payment through your wallet settles each request. No subscriptions.',
  },
  {
    icon: ShieldOff,
    title: 'No account, ever',
    body: 'Connect directly to a peer. There is no platform account to create or lose.',
  },
]

export default function P2PNetwork() {
  return (
    <section className="border-t border-ink-800/60 py-20 sm:py-28" id="network">
      <div className="container-page grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="order-2 lg:order-1">
          <Reveal>
            <span className="kicker">Decentralized compute</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">
              Compute isn't capped by your laptop.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-400">
              Run a model on your own machine, or reach a peer running one on theirs. The
              network finds a provider, opens a direct connection, and streams the response
              back, paid per token through the built-in wallet.
            </p>
          </Reveal>

          <div className="mt-9 space-y-6">
            {POINTS.map((point, i) => (
              <Reveal key={point.title} delay={0.14 + i * 0.06}>
                <div className="flex gap-3.5">
                  <point.icon className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-brand2-400" />
                  <div>
                    <p className="text-sm font-semibold text-ink-100">{point.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-400">{point.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.1} className="order-1 flex items-center justify-center lg:order-2">
          <div className="aspect-square w-full max-w-sm">
            <RouteDiagram />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
