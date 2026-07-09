import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export default function CopyChip({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)

  const onCopy = async () => {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <button
      onClick={onCopy}
      className="group flex max-w-full cursor-pointer items-center gap-1.5 rounded-md bg-ink-900/70 px-2 py-1 text-left font-mono text-[11px] text-ink-500 transition-colors duration-200 hover:text-ink-200"
      title="Copy SHA-256"
    >
      <span className="truncate">{value}</span>
      {copied ? (
        <Check className="h-3 w-3 flex-shrink-0 text-emerald-400" />
      ) : (
        <Copy className="h-3 w-3 flex-shrink-0 opacity-60 group-hover:opacity-100" />
      )}
    </button>
  )
}
