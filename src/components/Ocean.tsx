import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'
import { hasWebGL } from '../lib/device'

const OceanScene = lazy(() => import('../three/OceanScene'))

class Boundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * The fixed ocean behind the page. Still water paints immediately, then the 3D
 * scene loads in its own chunk and fades in. Without WebGL a rendered still of
 * the opening scene takes its place.
 */
export function Ocean({ onReady: onVisible }: { onReady: () => void }) {
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(!hasWebGL)
  const onReady = useCallback(() => setReady(true), [])
  useEffect(() => {
    if (ready || failed) onVisible()
  }, [ready, failed, onVisible])
  return (
    <>
      <div aria-hidden className="still-ocean fixed inset-0 -z-10">
        {!failed && (
          <div className={`h-full w-full transition-opacity duration-[1.8s] ease-out ${ready ? 'opacity-100' : 'opacity-0'}`}>
            <Boundary onFail={() => setFailed(true)}>
              <Suspense fallback={null}>
                <OceanScene onReady={onReady} />
              </Suspense>
            </Boundary>
          </div>
        )}
      </div>
      {failed && (
        <picture aria-hidden>
          <source media="(orientation: portrait)" srcSet="/fallback/hero-portrait.webp" />
          <img
            src="/fallback/hero.webp"
            alt=""
            className="absolute inset-x-0 top-0 -z-10 h-svh w-full mask-[linear-gradient(#000_70%,transparent)] object-cover"
          />
        </picture>
      )}
    </>
  )
}
