import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import QrisCard from './QrisCard'

const BASE_INVOICE = {
  id: 10,
  invoice_number: 'INV-2026-00010',
  status: 'pending_payment',
  subtotal: 150000,
  unique_code: 321,
  total_amount: 150321,
  qris_payload: '000201010212',
  qris_merchant_name: 'AwanBase Demo',
  due_at: new Date(Date.now() + 3600_000).toISOString(),
  user: { name: 'Andi Wijaya' },
  order: {
    items: [
      {
        id: 1,
        item_name: 'Domain .id',
        domain_name: 'usahaanda.id',
        duration_years: 1,
        subtotal: 150000,
      },
    ],
  },
}

describe('QrisCard', () => {
  it('renders QRIS amount, unique code highlight, and submits payment confirmation', async () => {
    const onSubmitConfirmation = vi.fn().mockResolvedValue(undefined)
    render(
      <MemoryRouter>
        <QrisCard invoice={BASE_INVOICE} onSubmitConfirmation={onSubmitConfirmation} />
      </MemoryRouter>
    )

    expect(screen.getByText('INV-2026-00010')).toBeInTheDocument()
    expect(screen.getByText('321')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Saya Sudah Bayar/i }))
    const submitBtn = screen.getByRole('button', { name: /Kirim Konfirmasi Pembayaran/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(onSubmitConfirmation).toHaveBeenCalledTimes(1)
    })
  })

  it('requires inline confirmation before calling onCancelInvoice', async () => {
    const onCancelInvoice = vi.fn().mockResolvedValue(undefined)
    render(
      <MemoryRouter>
        <QrisCard invoice={BASE_INVOICE} onCancelInvoice={onCancelInvoice} />
      </MemoryRouter>
    )

    fireEvent.click(screen.getByRole('button', { name: /Batalkan Pesanan Ini/i }))
    expect(onCancelInvoice).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: /Ya, Batalkan Tagihan/i }))
    await waitFor(() => {
      expect(onCancelInvoice).toHaveBeenCalledTimes(1)
    })
  })

  it('shows paid banner and download PDF trigger for paid invoices', () => {
    const onDownloadPdf = vi.fn()
    render(
      <MemoryRouter>
        <QrisCard
          invoice={{
            ...BASE_INVOICE,
            status: 'paid',
            paid_at: '2026-12-04T08:00:00Z',
          }}
          onDownloadPdf={onDownloadPdf}
        />
      </MemoryRouter>
    )

    expect(screen.getByText('Pembayaran Lunas Diverifikasi')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Unduh Invoice LUNAS \(PDF\)/i }))
    expect(onDownloadPdf).toHaveBeenCalledTimes(1)
  })
})
