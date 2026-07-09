import Hero from '@/components/sections/Hero'
import HowItWorks from '@/components/sections/HowItWorks'
import Features from '@/components/sections/Features'
import LocalServer from '@/components/sections/LocalServer'
import P2PNetwork from '@/components/sections/P2PNetwork'
import Security from '@/components/sections/Security'
import DownloadTeaser from '@/components/sections/DownloadTeaser'
import MobileTeaser from '@/components/sections/MobileTeaser'
import WebAppTeaser from '@/components/sections/WebAppTeaser'

export default function Home() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Features />
      <LocalServer />
      <P2PNetwork />
      <Security />
      <DownloadTeaser />
      <MobileTeaser />
      <WebAppTeaser />
    </>
  )
}
