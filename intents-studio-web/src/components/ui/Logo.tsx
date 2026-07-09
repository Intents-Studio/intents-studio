export default function Logo({ className }: { className?: string }) {
  const gradientId = 'is-logo-gradient'
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a855f7" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#0f1218" />
      <circle cx="16" cy="16" r="5.5" fill={`url(#${gradientId})`} />
      <circle cx="6" cy="9" r="2.1" fill="#a855f7" />
      <circle cx="26" cy="9" r="2.1" fill="#3b82f6" />
      <circle cx="6" cy="24" r="2.1" fill="#3b82f6" />
      <circle cx="26" cy="24" r="2.1" fill="#a855f7" />
      <path
        d="M8 10.5L13 14M24 10.5L19 14M8 22.5L13 18M24 22.5L19 18"
        stroke={`url(#${gradientId})`}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
