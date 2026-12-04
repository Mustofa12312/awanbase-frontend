import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2, User } from 'lucide-react'
import api, { downloadAuthorizedPdf } from '../lib/api'
import { getErrorMessage } from '../lib/format'
import { useAuth } from '../context/authContext'
import QrisCard from '../components/QrisCard'

export default function PaySharePage() {
  const { shareToken } = useParams()
  const { publicSettings } = useAuth()
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadInvoice = useCallback(async () => {
    try {
      const res = await api.get(`/public/pay/${shareToken}`)
      setInvoice(res.data.invoice)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Tautan pembayaran tidak ditemukan atau sudah tidak berlaku.'))
    } finally {
      setLoading(false)
    }
  }, [shareToken])

  useEffect(() => {
    void Promise.resolve().then(loadInvoice)
  }, [loadInvoice])

  const handleConfirm = async (formData) => {
    const res = await api.post(`/public/pay/${shareToken}/confirm`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    setInvoice(res.data.invoice)
  }

  const handleDownloadPdf = () => {
    if (!invoice) return
    downloadAuthorizedPdf(`/public/pay/${shareToken}/pdf`, `Invoice-${invoice.invoice_number}.pdf`)
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <p className="font-bold">{error}</p>
          <Link to="/" className="mt-4 inline-block text-sm font-semibold text-blue-600 hover:underline">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      {invoice?.user && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm">
          <div className="flex items-center gap-2.5">
            <User className="h-4 w-4 text-blue-600" />
            <div>
              <p className="font-bold text-slate-900">{invoice.user.name}</p>
              <p className="text-xs text-slate-500">{invoice.user.company_name || invoice.user.email}</p>
            </div>
          </div>
          <Link to="/login" className="text-xs font-semibold text-blue-600 hover:underline">
            Masuk Client Area
          </Link>
        </div>
      )}

      <QrisCard
        invoice={invoice}
        brandName={publicSettings?.brand_name || 'AwanBase'}
        onSubmitConfirmation={handleConfirm}
        onDownloadPdf={handleDownloadPdf}
      />
    </div>
  )
}
