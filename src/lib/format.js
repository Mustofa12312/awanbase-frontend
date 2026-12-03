export function formatRupiah(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return 'Rp 0'
  }
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}

export function formatDate(dateString) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(dateString) {
  if (!dateString) return '-'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return dateString
  return (
    date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }) +
    ', ' +
    date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }) +
    ' WIB'
  )
}

export function buildWhatsappUrl(phone, text) {
  const cleaned = String(phone || '').replace(/\D+/g, '')
  const normalized = cleaned.startsWith('0') ? '62' + cleaned.slice(1) : cleaned
  const base = normalized ? `https://wa.me/${normalized}` : 'https://wa.me/'
  return `${base}?text=${encodeURIComponent(text || '')}`
}

export function getErrorMessage(error, fallback = 'Terjadi kesalahan. Silakan coba lagi.') {
  const data = error?.response?.data
  if (data?.errors && typeof data.errors === 'object') {
    const firstKey = Object.keys(data.errors)[0]
    if (firstKey && Array.isArray(data.errors[firstKey]) && data.errors[firstKey][0]) {
      return data.errors[firstKey][0]
    }
  }
  return data?.message || error?.message || fallback
}

export function splitUniqueCode(totalAmount, uniqueCode) {
  const formatted = Number(totalAmount || 0).toLocaleString('id-ID')
  if (!uniqueCode) {
    return { prefix: `Rp ${formatted}`, code: '' }
  }
  const codeStr = String(uniqueCode).padStart(3, '0')
  if (formatted.endsWith(codeStr)) {
    return {
      prefix: 'Rp ' + formatted.slice(0, -codeStr.length),
      code: codeStr,
    }
  }
  return { prefix: `Rp ${formatted}`, code: '' }
}
