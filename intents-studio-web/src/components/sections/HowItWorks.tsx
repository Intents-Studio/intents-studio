import Reveal from '../ui/Reveal'

const STEPS = [
  {
    n: '01',
    title: 'Install and launch',
    body: 'No signup, no cloud API key. Open the app and you\'re in.',
  },
  {
    n: '02',
    title: 'Load a model',
    body: 'Pick one that fits your hardware, or borrow the network when yours isn\'t enough.',
  },
  {
    n: '03',
    title: 'Chat, or plug it into your editor',
    body: 'The same model, the same server, over an OpenAI- and Anthropic-compatible API.',
  },
  {
    n: '04',
    title: 'Run an intent',
    body: 'Swap, bridge, or move funds across chains. You approve every signature.',
  },
]

export default function HowItWorks() {
  return (
    <section className="border-t border-ink-800/60 py-20 sm:py-28" id="how-it-works">
      <div className="container-page">
        <Reveal>
          <span className="kicker">How it works</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">
            Four steps from install to on-chain.
          </h2>
        </Reveal>

        <div className="relative mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-ink-700 to-transparent lg:block" />
          {STEPS.map((step, i) => (
            <Reveal key={step.n} delay={i * 0.08}>
              <div className="relative">
                <span className="text-gradient font-mono text-sm font-semibold">{step.n}</span>
                <h3 className="mt-3 text-lg font-semibold text-ink-50">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-400">{step.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
