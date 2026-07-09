import { motion, useReducedMotion } from 'framer-motion'

const NODES = [
  { id: 'you', x: 40, y: 130, label: 'Your device' },
  { id: 'p1', x: 220, y: 40, label: 'Peer' },
  { id: 'p2', x: 220, y: 130, label: 'Peer' },
  { id: 'p3', x: 220, y: 220, label: 'Peer' },
]

const PATHS = [
  'M40,130 C110,90 150,70 220,40',
  'M40,130 C110,130 150,130 220,130',
  'M40,130 C110,170 150,190 220,220',
]

/**
 * A request leaving "your device," reaching the network, and a response
 * returning — the same claim as the hero, made literal and cheap (SVG +
 * Framer Motion, no second WebGL canvas) per the visual perf budget.
 */
export default function RouteDiagram() {
  const reduceMotion = useReducedMotion()

  return (
    <svg viewBox="0 0 260 260" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="route-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      {PATHS.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="url(#route-line)" strokeWidth={1.5} />
      ))}

      {!reduceMotion &&
        PATHS.map((d, i) => (
          <motion.circle
            key={`dot-${i}`}
            r={3.5}
            fill={i % 2 === 0 ? '#c084fc' : '#60a5fa'}
            animate={{ offsetDistance: ['0%', '100%'] }}
            transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.5, ease: 'easeInOut' }}
            style={{ offsetPath: `path("${d}")`, offsetRotate: '0deg' }}
          />
        ))}

      {NODES.map((node) => (
        <g key={node.id}>
          <circle
            cx={node.x}
            cy={node.y}
            r={node.id === 'you' ? 9 : 6.5}
            fill={node.id === 'you' ? '#c084fc' : '#141821'}
            stroke={node.id === 'you' ? 'none' : '#3b82f6'}
            strokeWidth={1.5}
          />
        </g>
      ))}
    </svg>
  )
}
