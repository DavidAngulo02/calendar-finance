import { describe, expect, it } from 'vitest'
import pkg from '../../../package.json'
import { APP_CONFIG } from '../../core/config/app.config'
import { CHANGELOG, CURRENT_VERSION } from '../changelog'

const SEMVER_RE = /^\d+\.\d+\.\d+$/
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const INTERNAL_JARGON_RE =
  /\b(MoneyInput|ToggleSwitch|BottomSheet|InfoTip|package\.json|Vitest|Tesseract(?:\.js)?|WebAuthn|IndexedDB|search_path|RLS)\b/i

describe('CHANGELOG', () => {
  it('contains valid, unique SemVer entries ordered with current version first', () => {
    expect(CHANGELOG.length).toBeGreaterThan(0)
    expect(CHANGELOG[0].version).toBe(CURRENT_VERSION)
    expect(APP_CONFIG.version).toBe(CURRENT_VERSION)

    const seen = new Set<string>()
    for (const release of CHANGELOG) {
      expect(release.version).toMatch(SEMVER_RE)
      expect(seen.has(release.version)).toBe(false)
      seen.add(release.version)

      expect(release.date).toMatch(ISO_DATE_RE)
      expect(release.title.trim().length).toBeGreaterThan(0)
      expect(release.title).not.toMatch(INTERNAL_JARGON_RE)
      expect(release.changes.length).toBeGreaterThan(0)
      for (const item of release.changes) {
        expect(['feat', 'improve', 'fix']).toContain(item.type)
        expect(item.text.trim().length).toBeGreaterThan(0)
        expect(item.text).not.toMatch(INTERNAL_JARGON_RE)
      }
    }
  })

  it('stays in sync with package.json version', () => {
    expect(pkg.version).toBe(CURRENT_VERSION)
  })
})
