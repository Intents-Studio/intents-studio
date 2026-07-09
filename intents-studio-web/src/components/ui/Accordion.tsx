import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

export default function AccordionItem({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="border-b border-ink-800/80 last:border-b-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between py-5 text-left"
        aria-expanded={open}
      >
        <span className="text-sm font-semibold text-ink-100">{title}</span>
        <ChevronDown
          className={`h-4 w-4 flex-shrink-0 text-ink-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="pb-6 text-sm leading-relaxed text-ink-400">{children}</div>}
    </div>
  )
}
