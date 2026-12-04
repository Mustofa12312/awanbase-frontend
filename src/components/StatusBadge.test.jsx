import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import StatusBadge from './StatusBadge'

describe('StatusBadge', () => {
  it('renders mapped Indonesian labels for invoice and service statuses', () => {
    const { rerender } = render(<StatusBadge status="pending_payment" />)
    expect(screen.getByText('Belum Bayar')).toBeInTheDocument()

    rerender(<StatusBadge status="paid" />)
    expect(screen.getByText('Lunas')).toBeInTheDocument()
  })

  it('prefers customLabel when provided', () => {
    render(<StatusBadge status="active" customLabel="Menunggu Aktivasi" />)
    expect(screen.getByText('Menunggu Aktivasi')).toBeInTheDocument()
  })
})
