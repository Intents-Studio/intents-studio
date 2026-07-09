import Reveal from '../ui/Reveal'
import CodeBlock from '../ui/CodeBlock'

const TOOLS = ['Cursor', 'Continue', 'Cline', 'Zed', 'Claude Code', 'Antigravity']

const SNIPPET = `curl http://localhost:5230/v1/models

curl -X POST http://localhost:5230/v1/chat/completions \\
  -H "Authorization: Bearer <your-key>" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"<id>","messages":[{"role":"user","content":"hi"}]}'`

export default function LocalServer() {
  return (
    <section className="border-t border-ink-800/60 py-20 sm:py-28" id="local-server">
      <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <Reveal>
            <span className="kicker">For developers</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink-50 sm:text-4xl">
              Your local model, everywhere you code.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-400">
              Start the local server from the Developer tab and it speaks an OpenAI- and
              Anthropic-compatible HTTP API at <code className="rounded bg-ink-900 px-1.5 py-0.5 font-mono text-[13px] text-brand-300">127.0.0.1:5230</code>.
              Point any compatible tool at it and keep working the way you already do.
            </p>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-7 flex flex-wrap gap-2">
              {TOOLS.map((tool) => (
                <span
                  key={tool}
                  className="rounded-full border border-ink-700/70 bg-ink-900/50 px-3.5 py-1.5 text-sm font-medium text-ink-300"
                >
                  {tool}
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="mt-6 text-sm leading-relaxed text-ink-500">
              Cursor needs a public HTTPS tunnel (a Cloudflare option is built in). Continue,
              Cline, Zed, and Claude Code work directly against localhost.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.12} className="flex items-center">
          <div className="w-full">
            <CodeBlock code={SNIPPET} label="bash" />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
