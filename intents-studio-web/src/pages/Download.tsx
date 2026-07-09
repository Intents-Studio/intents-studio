import { useEffect, useState } from 'react'
import { Apple, ExternalLink, MonitorDown, TerminalSquare } from 'lucide-react'
import Reveal from '@/components/ui/Reveal'
import AccordionItem from '@/components/ui/Accordion'
import CopyChip from '@/components/ui/CopyChip'
import CodeBlock from '@/components/ui/CodeBlock'
import { latestRelease } from '@/lib/releases'
import { detectOS, type DetectedOS } from '@/lib/os-detect'

const PLATFORM_ICONS: Record<string, typeof Apple> = {
  macOS: Apple,
  Windows: MonitorDown,
  Linux: TerminalSquare,
}

function groupByLabel() {
  const groups = new Map<string, typeof latestRelease.assets>()
  for (const asset of latestRelease.assets) {
    const list = groups.get(asset.label) ?? []
    list.push(asset)
    groups.set(asset.label, list)
  }
  return Array.from(groups.entries())
}

export default function Download() {
  const [os, setOs] = useState<DetectedOS>('unknown')

  useEffect(() => {
    detectOS().then(setOs)
  }, [])

  return (
    <div className="container-page py-16 sm:py-24">
      <Reveal>
        <span className="kicker">Download</span>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink-50 sm:text-5xl">
          Get Intents Studio
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-400">
          Version {latestRelease.version}, published {latestRelease.publishedAt}.{' '}
          <a
            href={latestRelease.notesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex cursor-pointer items-center gap-1 font-medium text-brand-400 hover:underline"
          >
            Release notes <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </Reveal>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {groupByLabel().map(([label, assets], i) => {
          const Icon = PLATFORM_ICONS[label] ?? MonitorDown
          const recommended = assets.some((a) => a.os === os)
          return (
            <Reveal key={label} delay={i * 0.06}>
              <div className={`card h-full p-6 ${recommended ? 'border-brand-500/50 shadow-glow' : ''}`}>
                <div className="flex items-center gap-2.5">
                  <Icon className="h-5 w-5 text-brand-400" />
                  <h2 className="text-base font-semibold text-ink-50">{label}</h2>
                  {recommended && (
                    <span className="ml-auto rounded-full bg-brand-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-300">
                      Recommended
                    </span>
                  )}
                </div>

                <div className="mt-5 space-y-4">
                  {assets.map((asset) => (
                    <div key={asset.fileName} className="border-t border-ink-800/70 pt-4 first:border-t-0 first:pt-0">
                      <a
                        href={asset.url}
                        className="flex cursor-pointer items-center justify-between rounded-lg bg-ink-900/60 px-3.5 py-2.5 text-sm font-medium text-ink-100 transition-colors duration-200 hover:bg-ink-800"
                      >
                        {asset.arch}
                        <span className="text-xs font-normal text-ink-500">{asset.sizeMb} MB</span>
                      </a>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-ink-600">{asset.fileName}</span>
                      </div>
                      <div className="mt-1.5">
                        <CopyChip value={asset.sha256} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          )
        })}
      </div>

      <Reveal delay={0.15}>
        <p className="mt-6 text-xs text-ink-600">
          SHA-256 hashes shown here will populate once the first signed release build ships.
          Verify with <code className="rounded bg-ink-900 px-1 py-0.5 font-mono">shasum -a 256 &lt;file&gt;</code> (macOS/Linux) or{' '}
          <code className="rounded bg-ink-900 px-1 py-0.5 font-mono">CertUtil -hashfile &lt;file&gt; SHA256</code> (Windows).
        </p>
      </Reveal>

      <Reveal delay={0.2}>
        <div id="install-help" className="card mt-16 scroll-mt-24 p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-ink-50">Having trouble installing?</h2>
          <p className="mt-1.5 text-sm text-ink-400">
            macOS is notarized once Apple Developer signing is live. Windows isn't
            code-signed yet, so you'll see a security warning on first run, that's expected
            for a project this early.
          </p>

          <div className="mt-4">
            <AccordionItem title="Windows: “Windows protected your PC”" defaultOpen>
              <p>SmartScreen flags unsigned installers by default. To continue:</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>Click <span className="font-medium text-ink-200">More info</span> on the warning dialog.</li>
                <li>Click <span className="font-medium text-ink-200">Run anyway</span>.</li>
              </ol>
              <p className="mt-2">
                Verify the SHA-256 hash above first if you want extra assurance before running it.
              </p>
            </AccordionItem>

            <AccordionItem title="macOS: “App is damaged and can’t be opened”">
              <p>This is Gatekeeper's quarantine flag on an unnotarized build. Clear it from Terminal:</p>
              <div className="mt-3">
                <CodeBlock code={`xattr -d com.apple.quarantine /Applications/Intents\\ Studio.app`} label="terminal" />
              </div>
              <p className="mt-2">Or right-click the app, choose Open, then confirm in the dialog that appears.</p>
            </AccordionItem>

            <AccordionItem title="Linux: AppImage won't run">
              <p>AppImages need the executable bit set before they'll launch:</p>
              <div className="mt-3">
                <CodeBlock code={`chmod +x Intents-Studio-*.AppImage\n./Intents-Studio-*.AppImage`} label="terminal" />
              </div>
            </AccordionItem>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.25}>
        <div className="mt-12 grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-ink-100">System requirements</h3>
            <ul className="mt-2 space-y-1 text-sm text-ink-400">
              <li>4 GB+ free RAM for on-device inference</li>
              <li>macOS 12+, Windows 10 21H2+, or a recent Linux distro</li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink-100">Prefer to build it yourself?</h3>
            <p className="mt-2 text-sm text-ink-400">
              The full source is on GitHub, including build instructions.
            </p>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-brand-400 hover:underline"
            >
              Build from source <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </Reveal>
    </div>
  )
}
