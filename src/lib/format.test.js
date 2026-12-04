import { describe, expect, it } from 'vitest'
import { buildWhatsappUrl, formatRupiah, getErrorMessage, splitUniqueCode } from './format'

describe('format helpers', () => {
  it('formats Rupiah values cleanly', () => {
    expect(formatRupiah(0)).toBe('Rp 0')
    expect(formatRupiah(null)).toBe('Rp 0')
    expect(formatRupiah(150321)).toBe('Rp 150.321')
  })

  it('normalizes leading zero in WhatsApp URL builder', () => {
    const url = buildWhatsappUrl('0812-3456-7890', 'Halo Admin')
    expect(url).toBe('https://wa.me/6281234567890?text=Halo%20Admin')
  })

  it('splits unique 3-digit payment suffix correctly', () => {
    expect(splitUniqueCode(150321, 321)).toEqual({
      prefix: 'Rp 150.',
      code: '321',
    })
    expect(splitUniqueCode(150000, null)).toEqual({
      prefix: 'Rp 150.000',
      code: '',
    })
  })

  it('extracts Laravel validation errors before generic message', () => {
    const err = {
      response: {
        data: {
          message: 'Fallback msg',
          errors: { email: ['Email wajib diisi.'] },
        },
      },
    }
    expect(getErrorMessage(err)).toBe('Email wajib diisi.')
    expect(getErrorMessage({}, 'Custom fallback')).toBe('Custom fallback')
  })
})
