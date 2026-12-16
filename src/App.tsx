import { useCallback, useEffect, useState } from 'react'
import { pauseScroll, resumeScroll, useDiveScroll } from './animations/scrollAnimations'
import { About } from './components/About'
import { Contact } from './components/Contact'
import { Cursor } from './components/Cursor'
import { DepthGauge } from './components/DepthGauge'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { Loader } from './components/Loader'
import { Navbar } from './components/Navbar'
import { Ocean } from './components/Ocean'
import { Packages } from './components/Packages'
import { Portfolio } from './components/Portfolio'
import { Services } from './components/Services'

export default function App() {
  /** Choosing a service or package fills in the subject of the enquiry. */
  const [subject, setSubject] = useState('')
  const [oceanReady, setOceanReady] = useState(false)
  const [entered, setEntered] = useState(false)
  const onOceanReady = useCallback(() => setOceanReady(true), [])
  const onEnter = useCallback(() => setEntered(true), [])
  useDiveScroll()
  useEffect(() => {
    if (entered) return
    pauseScroll()
    return resumeScroll
  }, [entered])
  return (
    <>
      <Loader ready={oceanReady} onEnter={onEnter} />
      <div inert={!entered}>
        <a href="#contact" className="sr-only z-50 bg-foam px-4 py-3 text-abyss focus:not-sr-only focus:fixed focus:top-4 focus:left-4">
          Skip to contact
        </a>
        <Ocean onReady={onOceanReady} />
        <Navbar />
        <main>
          <Hero entered={entered} />
          <About />
          <Services onEnquire={setSubject} />
          <Portfolio onEnquire={setSubject} />
          <Packages onEnquire={setSubject} />
          <Contact subject={subject} onSubject={setSubject} />
        </main>
        <Footer />
        <DepthGauge />
        <Cursor />
      </div>
    </>
  )
}
