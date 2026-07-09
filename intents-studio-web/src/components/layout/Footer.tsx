import { Link } from 'react-router-dom'
import { Github } from 'lucide-react'
import Logo from '../ui/Logo'

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Studio', href: '/#studio' },
      { label: 'Network', href: '/#network' },
      { label: 'For developers', href: '/#local-server' },
      { label: 'Download', href: '/download' },
      { label: 'Mobile', href: '/mobile' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'GitHub', href: 'https://github.com', external: true },
      { label: 'Documentation', href: 'https://github.com', external: true },
      { label: 'Security', href: '/#security' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="border-t border-ink-800/80 bg-ink-950">
      <div className="container-page py-14">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <Link to="/" className="flex cursor-pointer items-center gap-2">
              <Logo className="h-6 w-6" />
              <span className="text-sm font-semibold text-ink-50">Intents Studio</span>
            </Link>
            <p className="mt-3 max-w-[22ch] text-sm leading-relaxed text-ink-400">
              Open source. Non-custodial. Your keys, your model, your machine.
            </p>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink-700/70 px-3 py-1.5 text-xs font-medium text-ink-300 transition-colors duration-200 hover:border-brand-500/50 hover:text-ink-50"
            >
              <Github className="h-3.5 w-3.5" />
              Star on GitHub
            </a>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">{col.title}</h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) =>
                  link.external ? (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="cursor-pointer text-sm text-ink-300 transition-colors duration-200 hover:text-ink-50"
                      >
                        {link.label}
                      </a>
                    </li>
                  ) : (
                    <li key={link.label}>
                      <Link
                        to={link.href}
                        className="cursor-pointer text-sm text-ink-300 transition-colors duration-200 hover:text-ink-50"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-ink-800/80 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Intents Studio. All rights reserved.</p>
          <p>Runs on your machine. No account required.</p>
        </div>
      </div>
    </footer>
  )
}
