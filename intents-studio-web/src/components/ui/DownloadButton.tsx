import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { detectOS, OS_LABEL, type DetectedOS } from '@/lib/os-detect'

export default function DownloadButton({ className }: { className?: string }) {
  const [os, setOs] = useState<DetectedOS>('unknown')

  useEffect(() => {
    detectOS().then(setOs)
  }, [])

  return (
    <Link to="/download" className={`btn-primary cursor-pointer ${className ?? ''}`}>
      <Download className="h-4 w-4" />
      Download for {OS_LABEL[os]}
    </Link>
  )
}
