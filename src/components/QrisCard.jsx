import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeCanvas } from 'qrcode.react'
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  HelpCircle,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import { formatDateTime, formatRupiah, getErrorMessage, splitUniqueCode } from '../lib/format'
import StatusBadge from './StatusBadge'

function useCountdown(dueAt) {
  const [remaining, setRemaining] = useState('')

  useEffect(() => {
    if (!dueAt) return
    const update = () => {
      const diffMs = new Date(dueAt).getTime() - Date.now()
      if (diffMs <= 0) {
        setRemaining('Waktu pembayaran berakhir')
        return
      }
      const totalSeconds = Math.floor(diffMs / 1000)
      const hrs = Math.floor(totalSeconds / 3600)
      const mins = Math.floor((totalSeconds % 3600) / 60)
      const secs = totalSeconds % 60
      setRemaining(
        `${String(hrs).padStart(2, '0')}j : ${String(mins).padStart(2, '0')}m : ${String(secs).padStart(2, '0')}d`
      )
    }
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [dueAt])

  return remaining
}

export default function QrisCard({
  invoice,
  brandName = 'AwanBase',
  onSubmitConfirmation,
  onDownloadPdf,
  onCancelInvoice,
}) {
  const qrCanvasWrapRef = useRef(null)
  const countdown = useCountdown(invoice?.due_at)
  const [copiedNominal, setCopiedNominal] = useState(false)
  const [copiedShare, setCopiedShare] = useState(false)
  const [showConfirmForm, setShowConfirmForm] = useState(false)
  const [showGuide, setShowGuide] = useState(false)

  const [senderName, setSenderName] = useState('')
  const [paymentChannel, setPaymentChannel] = useState('BCA Mobile / QRIS')
  const [clientNotes, setClientNotes] = useState('')
  const [proofFile, setProofFile] = useState(null)
  const [proofPreviewUrl, setProofPreviewUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  const selectProofFile = (file) => {
    setProofPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return file ? URL.createObjectURL(file) : ''
    })
    setProofFile(file || null)
  }

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl)
    }
  }, [proofPreviewUrl])

  if (!invoice) return null

  const { prefix, code } = splitUniqueCode(invoice.total_amount, invoice.unique_code)
  const canConfirm = invoice.status === 'pending_payment' || invoice.status === 'rejected'
  const merchantLabel = invoice.qris_merchant_name || brandName

  const handleOpenConfirmForm = () => {
    if (!showConfirmForm && !senderName && invoice.user?.name) {
      setSenderName(invoice.user.name)
    }
    setShowConfirmForm((prev) => !prev)
  }

  const handleCopyNominal = async () => {
    try {
      await navigator.clipboard.writeText(String(invoice.total_amount))
      setCopiedNominal(true)
      setTimeout(() => setCopiedNominal(false), 2000)
    } catch {
      // ignore clipboard error
    }
  }

  const handleCopyShareUrl = async () => {
    if (!invoice.order?.share_url) return
    try {
      await navigator.clipboard.writeText(invoice.order.share_url)
      setCopiedShare(true)
      setTimeout(() => setCopiedShare(false), 2000)
    } catch {
      // ignore
    }
  }

  const handleDownloadQrisImage = () => {
    const sourceCanvas = qrCanvasWrapRef.current?.querySelector('canvas')
    if (!sourceCanvas) return

    const exportCanvas = document.createElement('canvas')
    const width = 640
    const height = 860
    exportCanvas.width = width
    exportCanvas.height = height

    const ctx = exportCanvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    // Header bar
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, width, 120)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 28px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(brandName.toUpperCase(), width / 2, 48)

    ctx.fillStyle = '#93c5fd'
    ctx.font = '600 15px sans-serif'
    ctx.fillText(`QRIS PEMBAYARAN RESMI • ${invoice.invoice_number}`, width / 2, 78)

    ctx.fillStyle = '#cbd5e1'
    ctx.font = '14px sans-serif'
    ctx.fillText(`Merchant: ${merchantLabel}`, width / 2, 102)

    // QR Code card border
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2
    ctx.strokeRect(100, 154, 440, 440)

    ctx.drawImage(sourceCanvas, 120, 174, 400, 400)

    // Amount box
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(70, 624, 500, 134)
    ctx.strokeStyle = '#cbd5e1'
    ctx.strokeRect(70, 624, 500, 134)

    ctx.fillStyle = '#475569'
    ctx.font = '600 16px sans-serif'
    ctx.fillText('TOTAL TRANSFER PAS (TERMASUK KODE UNIK)', width / 2, 662)

    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 38px monospace'
    ctx.fillText(formatRupiah(invoice.total_amount), width / 2, 714)

    ctx.fillStyle = '#64748b'
    ctx.font = '14px sans-serif'
    ctx.fillText('Scan atau unggah dari galeri di GoPay, OVO, DANA, ShopeePay & m-Banking', width / 2, 810)

    const link = document.createElement('a')
    link.download = `QRIS-${invoice.invoice_number}.png`
    link.href = exportCanvas.toDataURL('image/png')
    link.click()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('sender_name', senderName)
      formData.append('payment_channel', paymentChannel)
      if (clientNotes) formData.append('client_notes', clientNotes)
      if (proofFile) formData.append('proof_image', proofFile)

      await onSubmitConfirmation(formData)
      setShowConfirmForm(false)
      selectProofFile(null)
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Gagal mengirim konfirmasi pembayaran.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmCancel = async () => {
    if (!onCancelInvoice) return
    setCancelError('')
    setCancelling(true)
    try {
      await onCancelInvoice()
      setConfirmingCancel(false)
    } catch (err) {
      setCancelError(getErrorMessage(err, 'Gagal membatalkan tagihan.'))
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
        <div>
          <p className="text-xs font-medium tracking-wider text-blue-300 uppercase">Invoice Tagihan Resmi</p>
          <h2 className="font-mono text-lg font-bold">{invoice.invoice_number}</h2>
        </div>
        <div className="flex items-center gap-2">
          {invoice.order?.share_url && (
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
            >
              <Copy className="h-3 w-3" />
              {copiedShare ? 'Link Disalin!' : 'Salin Link'}
            </button>
          )}
          <StatusBadge status={invoice.status} customLabel={invoice.status_label} />
        </div>
      </div>

      {/* Status-specific banners */}
      {invoice.status === 'waiting_verification' && (
        <div className="flex items-start gap-3 border-b border-blue-100 bg-blue-50 px-5 py-4 text-blue-900">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
          <div className="text-sm">
            <p className="font-semibold">Pembayaran Sedang Diverifikasi & Layanan Diproses</p>
            <p className="mt-0.5 text-blue-800">
              Admin kami sedang mencocokkan mutasi masuk nominal{' '}
              <span className="font-mono font-bold">{formatRupiah(invoice.total_amount)}</span> dan menyiapkan
              domain/hosting Anda. Tanggal mulai & berakhir akan tampil otomatis setelah layanan aktif.
            </p>
          </div>
        </div>
      )}

      {invoice.status === 'rejected' && (
        <div className="flex items-start gap-3 border-b border-rose-200 bg-rose-50 px-5 py-4 text-rose-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="text-sm">
            <p className="font-semibold">Konfirmasi Pembayaran Perlu Diperbaiki</p>
            <p className="mt-0.5">{invoice.rejection_reason || 'Silakan periksa kembali nominal dan bukti transfer Anda.'}</p>
          </div>
        </div>
      )}

      {(invoice.status === 'expired' || invoice.status === 'cancelled') && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-5 py-4 text-slate-800">
          <div className="flex items-start gap-3">
            <Ban className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
            <div className="text-sm">
              <p className="font-bold">
                {invoice.status === 'expired' ? 'Tagihan Telah Kedaluwarsa' : 'Tagihan Telah Dibatalkan'}
              </p>
              <p className="text-xs text-slate-600">
                Batas waktu pembayaran QRIS telah berakhir. Silakan buat pesanan baru jika ingin melanjutkan.
              </p>
            </div>
          </div>
          <Link
            to="/checkout"
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            Buat Pesanan Baru
          </Link>
        </div>
      )}

      {invoice.status === 'paid' && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="text-sm">
              <p className="font-bold">Pembayaran Lunas Diverifikasi</p>
              <p className="text-emerald-800">Lunas pada {formatDateTime(invoice.paid_at)}</p>
            </div>
          </div>
          {onDownloadPdf && (
            <button
              type="button"
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <FileText className="h-4 w-4" />
              Unduh Invoice LUNAS (PDF)
            </button>
          )}
        </div>
      )}

      <div className="p-5 sm:p-6">
        {/* Amount highlight box */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Total Pembayaran Pas (Termasuk Kode Unik {invoice.unique_code})
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <span className="font-mono text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {prefix}
              {code && (
                <span className="ml-0.5 rounded-md bg-amber-200 px-1.5 py-0.5 text-amber-950">{code}</span>
              )}
            </span>
            <button
              type="button"
              onClick={handleCopyNominal}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedNominal ? 'Tersalin!' : 'Salin Nominal'}
            </button>
          </div>
          {canConfirm && invoice.due_at && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-medium text-amber-700">
              <Clock className="h-3.5 w-3.5" />
              Batas bayar: {formatDateTime(invoice.due_at)} ({countdown})
            </p>
          )}
        </div>

        {/* QRIS Code Section when pending/rejected */}
        {canConfirm && invoice.qris_payload && (
          <div className="mt-6 flex flex-col items-center">
            <div className="w-full max-w-xs rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2 text-xs font-bold text-slate-700">
                <span className="tracking-wider text-blue-700">QRIS DINAMIS</span>
                <span className="truncate pl-2 text-right">{merchantLabel}</span>
              </div>
              <div ref={qrCanvasWrapRef} className="flex justify-center">
                <QRCodeCanvas
                  value={invoice.qris_payload}
                  size={232}
                  level="M"
                  includeMargin={true}
                />
              </div>
              <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-500">
                Pastikan nama merchant tertera <strong className="text-slate-700">{merchantLabel}</strong> & nominal
                otomatis terisi <strong className="text-slate-700">{formatRupiah(invoice.total_amount)}</strong>
              </p>
            </div>

            <div className="mt-4 flex w-full flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleDownloadQrisImage}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Simpan / Unduh Gambar QRIS
              </button>

              {onSubmitConfirmation && (
                <button
                  type="button"
                  onClick={handleOpenConfirmForm}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {showConfirmForm ? 'Tutup Form Konfirmasi' : 'Saya Sudah Bayar'}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {showGuide ? 'Sembunyikan Panduan Bayar QRIS' : 'Cara bayar QRIS jika membuka dari HP yang sama?'}
            </button>

            {showGuide && (
              <div className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                <p className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Smartphone className="h-4 w-4 text-blue-600" /> Panduan Bayar QRIS Dari HP
                </p>
                <ol className="mt-2 list-decimal space-y-1 pl-4">
                  <li>
                    Tekan tombol <strong>Simpan / Unduh Gambar QRIS</strong> di atas untuk menyimpan gambar ke galeri HP.
                  </li>
                  <li>
                    Buka aplikasi m-Banking atau e-Wallet (BCA, BRI, Mandiri, GoPay, DANA, OVO, ShopeePay) lalu pilih menu{' '}
                    <strong>Scan / Bayar QRIS</strong>.
                  </li>
                  <li>Pilih ikon <strong>Galeri / Upload Gambar</strong>, lalu pilih gambar QRIS yang baru disimpan.</li>
                  <li>
                    Periksa nominal otomatis pas (hingga 3 digit terakhir), selesaikan PIN, lalu tekan{' '}
                    <strong>Saya Sudah Bayar</strong> di halaman ini.
                  </li>
                </ol>
              </div>
            )}
          </div>
        )}

        {/* Confirmation Form */}
        {canConfirm && showConfirmForm && onSubmitConfirmation && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Konfirmasi Pembayaran QRIS</h3>
              <p className="text-xs text-slate-600">
                Masukkan nama pengirim agar Admin cepat mencocokkan mutasi dengan kode unik Anda.
              </p>
            </div>

            {submitError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {submitError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Pengirim di Rekening / E-Wallet *
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Aplikasi Pembayaran *
                </label>
                <select
                  value={paymentChannel}
                  onChange={(e) => setPaymentChannel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="BCA Mobile / QRIS">BCA Mobile / myBCA</option>
                  <option value="BRI / BRImo QRIS">BRI / BRImo</option>
                  <option value="Mandiri Livin QRIS">Mandiri Livin</option>
                  <option value="BNI Mobile QRIS">BNI Mobile</option>
                  <option value="GoPay">GoPay</option>
                  <option value="DANA">DANA</option>
                  <option value="OVO">OVO</option>
                  <option value="ShopeePay">ShopeePay</option>
                  <option value="Bank / E-Wallet Lainnya">Bank / E-Wallet Lainnya</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Unggah Bukti Transfer / Screenshot (Opsional, maks 5MB)
              </label>
              {!proofPreviewUrl ? (
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-600 hover:border-blue-400">
                  <Upload className="h-4 w-4 text-blue-600" />
                  <span>Pilih file gambar (JPG, PNG, WEBP)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => selectProofFile(e.target.files?.[0] || null)}
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={proofPreviewUrl}
                      alt="Pratinjau bukti"
                      className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">{proofFile.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {(proofFile.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectProofFile(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Hapus
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Catatan Tambahan (Opsional)</label>
              <textarea
                rows={2}
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                placeholder="Misal: Sudah transfer pukul 14:20 WIB"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Mengirim Konfirmasi...' : 'Kirim Konfirmasi Pembayaran'}
            </button>
          </form>
        )}

        {/* Confirmation History if present */}
        {(invoice.payment_confirmations || []).length > 0 && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Riwayat Konfirmasi Pembayaran
            </h3>
            <div className="mt-3 space-y-2">
              {invoice.payment_confirmations.map((conf) => (
                <div
                  key={conf.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {conf.sender_name || '-'} ({conf.payment_channel || '-'})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Dikirim {formatDateTime(conf.created_at)}
                      {conf.admin_notes ? ` • Catatan Admin: ${conf.admin_notes}` : ''}
                    </p>
                  </div>
                  <StatusBadge
                    status={
                      conf.status === 'approved'
                        ? 'paid'
                        : conf.status === 'rejected'
                        ? 'rejected'
                        : 'waiting_verification'
                    }
                    customLabel={
                      conf.status === 'approved'
                        ? 'Disetujui'
                        : conf.status === 'rejected'
                        ? 'Ditolak'
                        : 'Diproses'
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Itemized Breakdown */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">Rincian Layanan</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {(invoice.order?.items || []).map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{item.item_name}</p>
                  <p className="font-mono text-xs text-slate-500">
                    {item.domain_name} • {item.duration_years} Tahun
                  </p>
                </div>
                <p className="font-mono font-semibold text-slate-900">{formatRupiah(item.subtotal)}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono">{formatRupiah(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Kode Unik Pembayaran</span>
              <span className="font-mono">Rp {invoice.unique_code}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Total</span>
              <span className="font-mono">{formatRupiah(invoice.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Client Self-Cancel Action */}
        {canConfirm && onCancelInvoice && (
          <div className="mt-5 border-t border-slate-200 pt-4">
            {cancelError && (
              <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {cancelError}
              </div>
            )}

            {!confirmingCancel ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmingCancel(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-rose-600"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Batalkan Pesanan Ini
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                <p className="font-medium">
                  Yakin ingin membatalkan tagihan ini? Layanan domain/hosting pada pesanan ini ikut dibatalkan.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => setConfirmingCancel(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={handleConfirmCancel}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {cancelling ? 'Membatalkan...' : 'Ya, Batalkan Tagihan'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
