export type DetectedOS = 'mac-arm' | 'mac-intel' | 'windows' | 'linux' | 'unknown'

interface UADataBrand {
  brand: string
  version: string
}

interface NavigatorUAData {
  platform: string
  brands: UADataBrand[]
  getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }>
}

function fromUserAgentString(ua: string): DetectedOS {
  const s = ua.toLowerCase()
  if (s.includes('mac os') || s.includes('macintosh')) {
    // Apple Silicon Safari still reports "Intel" in the classic UA string;
    // this is a best-effort guess, refined below when userAgentData is available.
    return s.includes('arm') ? 'mac-arm' : 'mac-intel'
  }
  if (s.includes('win')) return 'windows'
  if (s.includes('linux') && !s.includes('android')) return 'linux'
  return 'unknown'
}

/**
 * Best-effort client OS detection to highlight the right download button.
 * Never the only way to get a platform's installer — the full matrix is
 * always rendered alongside it.
 */
export async function detectOS(): Promise<DetectedOS> {
  if (typeof navigator === 'undefined') return 'unknown'

  const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData
  if (uaData) {
    const platform = uaData.platform.toLowerCase()
    if (platform.includes('mac')) {
      try {
        const hints = await uaData.getHighEntropyValues?.(['architecture'])
        if (hints?.architecture === 'arm') return 'mac-arm'
        return 'mac-intel'
      } catch {
        return 'mac-intel'
      }
    }
    if (platform.includes('win')) return 'windows'
    if (platform.includes('linux')) return 'linux'
  }

  return fromUserAgentString(navigator.userAgent)
}

export const OS_LABEL: Record<DetectedOS, string> = {
  'mac-arm': 'macOS (Apple Silicon)',
  'mac-intel': 'macOS (Intel)',
  windows: 'Windows',
  linux: 'Linux',
  unknown: 'your platform',
}
