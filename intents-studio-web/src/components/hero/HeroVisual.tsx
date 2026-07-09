import { lazy, Suspense, useEffect, useState } from 'react'

const NetworkScene = lazy(() => import('./NetworkScene'))

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
  } catch {
    return false
  }
}

/** Static gradient fallback: reduced-motion, no-WebGL, crawlers, and the loading state. */
function Poster() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="h-64 w-64 rounded-full bg-brand-radial blur-2xl sm:h-80 sm:w-80" />
      <div className="absolute h-20 w-20 rounded-full border border-brand-400/30 sm:h-28 sm:w-28" />
      <div className="absolute h-40 w-40 rounded-full border border-brand2-400/20 sm:h-56 sm:w-56" />
    </div>
  )
}

export default function HeroVisual() {
  const [canAnimate, setCanAnimate] = useState(false)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setCanAnimate(!reduced && hasWebGL())
  }, [])

  return (
    <div className="relative h-full w-full">
      {canAnimate ? (
        <Suspense fallback={<Poster />}>
          <NetworkScene />
        </Suspense>
      ) : (
        <Poster />
      )}
    </div>
  )
}
