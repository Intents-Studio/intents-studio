import {
  Cpu,
  Fingerprint,
  Layers,
  MessageSquare,
  Network,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from 'lucide-react'
import Reveal from '../ui/Reveal'

const STUDIO_ITEMS = [
  { icon: Cpu, title: 'On-device inference', body: 'Runs on your hardware through QVAC. Nothing leaves your machine unless you choose.' },
  { icon: SlidersHorizontal, title: 'Per-model load config', body: 'Context length, GPU offload, and device, set per model, not app-wide.' },
  { icon: Layers, title: 'Generation params and embeddings', body: 'Temperature, top-p, top-k, seed, penalties, plus a live embeddings playground.' },
  { icon: MessageSquare, title: 'Claude-grade chat', body: 'Streaming responses, markdown, tool-call cards, and multi-thread history.' },
]

const NETWORK_ITEMS = [
  { icon: Network, title: 'P2P compute swarm', body: "Borrow a peer's GPU over a direct connection when your own hardware is not enough." },
  { icon: Wallet, title: 'Non-custodial wallet', body: 'Keys are generated and stored locally. They are never transmitted anywhere.' },
  { icon: Fingerprint, title: 'Explicit approval, always', body: 'Every signature requires your confirmation. Nothing executes silently.' },
  { icon: Sparkles, title: 'Earn by sharing compute', body: 'Get paid per token for spare GPU cycles.', badge: 'Roadmap' },
]

export default function Features() {
  return (
    <section className="border-t border-ink-800/60 py-20 sm:py-28" id="studio">
      <div className="container-page">
        <Reveal className="max-w-2xl">
          <span className="kicker">What you get</span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">
            One app, two things it's actually good at.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2 lg:gap-8">
          <Reveal>
            <div className="card h-full p-7 sm:p-8">
              <div className="flex items-center gap-2.5">
                <Server className="h-5 w-5 text-brand-400" />
                <h3 className="text-lg font-semibold text-ink-50">A real local AI studio</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-400">
                Familiar if you've used LM Studio: load a model, tune it, chat with it, or point
                your editor at it.
              </p>
              <ul className="mt-7 space-y-6">
                {STUDIO_ITEMS.map((item) => (
                  <li key={item.title} className="flex gap-3.5">
                    <item.icon className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-brand-400" />
                    <div>
                      <p className="text-sm font-semibold text-ink-100">{item.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink-400">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="card h-full p-7 sm:p-8">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-brand2-400" />
                <h3 className="text-lg font-semibold text-ink-50">Decentralized by default</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-400">
                Where it stops being just another local-model app: a compute network and a
                wallet that can act.
              </p>
              <ul className="mt-7 space-y-6">
                {NETWORK_ITEMS.map((item) => (
                  <li key={item.title} className="flex gap-3.5">
                    <item.icon className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 text-brand2-400" />
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold text-ink-100">
                        {item.title}
                        {item.badge && (
                          <span className="rounded-full border border-ink-700 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink-500">
                            {item.badge}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink-400">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
