import { afterEach, describe, expect, it, vi } from 'vitest'
import { hybridAiService } from '../services/HybridAiService'

describe('HybridAiService', () => {
  afterEach(() => {
    delete (globalThis as Record<string, unknown>).LanguageModel
    delete (globalThis as Record<string, unknown>).Summarizer
    vi.restoreAllMocks()
  })

  it('uses Chrome LanguageModel on-device first when available without hitting cloud', async () => {
    const destroySpy = vi.fn()
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    ;(globalThis as Record<string, unknown>).LanguageModel = {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        prompt: vi.fn().mockResolvedValue(
          JSON.stringify({
            title: 'Spotify Duo',
            amount: 169,
            currency: 'MXN',
            kind: 'subscription',
            cycle: 'monthly',
            startDate: '2026-12-29',
            category: 'Música',
            markAsPaid: false,
            addToSavings: false,
          })
        ),
        destroy: destroySpy,
      }),
    }

    const parsed = await hybridAiService.parseQuickText('spotify duo 169 al mes', {
      currency: 'MXN',
      aiMode: 'hybrid',
      aiCloudEnabled: true,
      aiProxyUrl: 'https://example-proxy.run.app',
    })

    expect(parsed.engine).toBe('chrome-local')
    expect(parsed.iconKey).toBe('spotify')
    expect(parsed.amount).toBe(169)
    expect(destroySpy).toHaveBeenCalledTimes(1)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('falls back to offline deterministic parser when browser lacks Chrome AI and cloud is off', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const parsed = await hybridAiService.parseQuickText('ayer gasté 450 en gasolina pago único', {
      currency: 'MXN',
      aiMode: 'hybrid',
      aiCloudEnabled: false,
    })

    expect(parsed.engine).toBe('offline-rules')
    expect(parsed.amount).toBe(450)
    expect(parsed.cycle).toBe('once')
    expect(parsed.category).toBe('Transporte')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('never calls cloud proxy for balance advice when aiMode is local_only', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const res = await hybridAiService.adviseBalance(
      {
        totalBalance: 9000,
        reservedTotal: 2000,
        remaining: 7000,
        isShort: false,
        shortBy: 0,
        strategies: [
          {
            id: 'balanced',
            title: 'Equilibrada',
            description: 'Balanceada',
            savingsAmount: 2100,
            slices: [],
          },
        ],
        tip: 'base',
      },
      2,
      {
        currency: 'MXN',
        aiMode: 'local_only',
        aiCloudEnabled: true,
        aiProxyUrl: 'https://example-proxy.run.app',
      }
    )

    expect(res.engine).toBe('offline-rules')
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
