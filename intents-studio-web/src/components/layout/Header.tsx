import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Github, Menu, X } from 'lucide-react'
import Logo from '../ui/Logo'

const NAV_LINKS = [
  { label: 'Studio', href: '/#studio' },
  { label: 'Network', href: '/#network' },
  { label: 'For developers', href: '/#local-server' },
  { label: 'Mobile', href: '/mobile' },
]

export default function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-300 ${
        scrolled ? 'border-b border-ink-800/80 bg-ink-950/80 backdrop-blur-lg' : 'border-b border-transparent'
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 cursor-pointer" onClick={() => setOpen(false)}>
          <Logo className="h-7 w-7" />
          <span className="text-[15px] font-semibold tracking-tight text-ink-50">Intents Studio</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.href}
              to={link.href}
              className="cursor-pointer rounded-full px-4 py-2 text-sm font-medium text-ink-300 transition-colors duration-200 hover:bg-ink-900/70 hover:text-ink-50"
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="cursor-pointer rounded-full p-2 text-ink-300 transition-colors duration-200 hover:bg-ink-900/70 hover:text-ink-50"
            aria-label="View source on GitHub"
          >
            <Github className="h-[18px] w-[18px]" />
          </a>
          <Link to="/download" className="btn-primary cursor-pointer !px-5 !py-2.5 text-sm">
            Download
          </Link>
        </div>

        <button
          className="cursor-pointer rounded-lg p-2 text-ink-200 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink-800 bg-ink-950 px-5 pb-6 pt-2 lg:hidden">
          <nav className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.href}
                to={link.href}
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-lg px-3 py-3 text-base font-medium text-ink-200 hover:bg-ink-900/70"
              >
                {link.label}
              </NavLink>
            ))}
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="cursor-pointer rounded-lg px-3 py-3 text-base font-medium text-ink-200 hover:bg-ink-900/70"
            >
              GitHub
            </a>
          </nav>
          <Link to="/download" onClick={() => setOpen(false)} className="btn-primary mt-3 w-full cursor-pointer">
            Download for free
          </Link>
        </div>
      )}
    </header>
  )
}
