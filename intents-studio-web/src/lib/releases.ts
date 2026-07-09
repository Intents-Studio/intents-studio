import type { DetectedOS } from './os-detect'

export interface ReleaseAsset {
  os: DetectedOS
  label: string
  arch: string
  fileName: string
  /** Relative/placeholder until the real electron-builder + GitHub Releases pipeline exists. */
  url: string
  sizeMb: number
  sha256: string
}

export interface Release {
  version: string
  publishedAt: string
  notesUrl: string
  assets: ReleaseAsset[]
}

/**
 * Placeholder release data.
 *
 * There is no electron-builder config, GitHub Actions release workflow, or
 * tagged release yet — see docs/architecture/landing-page/DOWNLOAD_MECHANISM.md
 * (Phase 0) in the main repo. Once that pipeline exists, replace this with a
 * build-time fetch of `GET /repos/<org>/<repo>/releases/latest` and drop this
 * file. The shape here (`Release`/`ReleaseAsset`) is intentionally the same
 * shape that fetch would return, so swapping it out later doesn't touch any
 * component.
 */
export const latestRelease: Release = {
  version: '0.1.0-alpha',
  publishedAt: '2026-07-07',
  notesUrl: 'https://github.com/intents-studio/intents-studio/releases',
  assets: [
    {
      os: 'mac-arm',
      label: 'macOS',
      arch: 'Apple Silicon',
      fileName: 'Intents-Studio-0.1.0-arm64.dmg',
      url: '#',
      sizeMb: 148,
      sha256: 'pending-first-release-build',
    },
    {
      os: 'mac-intel',
      label: 'macOS',
      arch: 'Intel',
      fileName: 'Intents-Studio-0.1.0-x64.dmg',
      url: '#',
      sizeMb: 152,
      sha256: 'pending-first-release-build',
    },
    {
      os: 'windows',
      label: 'Windows',
      arch: 'x64',
      fileName: 'Intents-Studio-Setup-0.1.0.exe',
      url: '#',
      sizeMb: 165,
      sha256: 'pending-first-release-build',
    },
    {
      os: 'linux',
      label: 'Linux',
      arch: 'x64 · AppImage',
      fileName: 'Intents-Studio-0.1.0.AppImage',
      url: '#',
      sizeMb: 171,
      sha256: 'pending-first-release-build',
    },
    {
      os: 'linux',
      label: 'Linux',
      arch: 'x64 · .deb',
      fileName: 'intents-studio_0.1.0_amd64.deb',
      url: '#',
      sizeMb: 118,
      sha256: 'pending-first-release-build',
    },
  ],
}

export function assetFor(os: DetectedOS): ReleaseAsset | undefined {
  return latestRelease.assets.find((a) => a.os === os)
}
