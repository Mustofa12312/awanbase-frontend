import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'
import api, { downloadAuthorizedPdf } from '../../lib/api'
import { getErrorMessage } from '../../lib/format'
import { useAuth } from '../../context/authContext'
import QrisCard from '../../components/QrisCard'

export default function ClientInvoiceDetailPage() {
  const { id } = useParams()
  const { publicSettings } = useAuth()
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .get(`/client/invoices/${id}`)
      .then((res) => {
        if (!active) return
        setInvoice(res.data.invoice)
        setError('')
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Tagihan tidak dapat diakses.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  const handleConfirm = async (formData) => {
    const res = await api.post(`/client/invoices/${id}/confirm`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    setInvoice(res.data.invoice)
  }

  const handleDownloadPdf = () => {
    if (!invoice) return
    downloadAuthorizedPdf(`/client/invoices/${invoice.id}/pdf`, `Invoice-${invoice.invoice_number}.pdf`)
  }

  const handleCancelInvoice = async () => {
    const res = await api.post(`/client/invoices/${id}/cancel`)
    setInvoice(res.data.invoice)
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p className="font-bold">{error}</p>
        <Link to="/client/invoices" className="mt-3 inline-block font-semibold text-blue-600 hover:underline">
          Kembali ke daftar tagihan
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        to="/client/invoices"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Riwayat Tagihan
      </Link>

      <QrisCard
        invoice={invoice}
        brandName={publicSettings?.brand_name || 'AwanBase'}
        onSubmitConfirmation={handleConfirm}
        onDownloadPdf={handleDownloadPdf}
        onCancelInvoice={handleCancelInvoice}
      />
    </div>
  )
}
