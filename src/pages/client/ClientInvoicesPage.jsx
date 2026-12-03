import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Eye, Loader2, QrCode, Search } from 'lucide-react'
import api, { downloadAuthorizedPdf } from '../../lib/api'
import { formatDateTime, formatRupiah } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'

export default function ClientInvoicesPage() {
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    const params = statusFilter !== 'all' ? { status: statusFilter } : {}
    api
      .get('/client/invoices', { params })
      .then((res) => {
        if (active) setInvoices(res.data.invoices || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [statusFilter])

  const filteredInvoices = invoices.filter((inv) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    const invMatch = inv.invoice_number.toLowerCase().includes(q)
    const itemMatch = (inv.order?.items || []).some((i) => i.domain_name.toLowerCase().includes(q))
    return invMatch || itemMatch
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Riwayat Tagihan & Invoice PDF</h1>
        <p className="mt-1 text-sm text-slate-500">
          Akses QRIS pembayaran dan unduh invoice resmi berstempel LUNAS.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <select
          value={statusFilter}
          onChange={(e) => {
            setLoading(true)
            setStatusFilter(e.target.value)
          }}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700"
        >
          <option value="all">Semua Status</option>
          <option value="pending_payment">Belum Bayar</option>
          <option value="waiting_verification">Menunggu Verifikasi</option>
          <option value="paid">Lunas</option>
          <option value="rejected">Ditolak</option>
          <option value="expired">Kedaluwarsa</option>
        </select>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. invoice atau domain..."
            className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : filteredInvoices.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Belum ada tagihan ditemukan.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">No. Invoice</th>
                  <th className="px-5 py-3.5">Layanan</th>
                  <th className="px-5 py-3.5">Total QRIS</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Tanggal</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => {
                  const needsPayment = inv.status === 'pending_payment' || inv.status === 'rejected'
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="font-mono font-bold text-slate-900">{inv.invoice_number}</p>
                        <span className="text-[11px] font-medium text-slate-400">
                          {inv.order?.order_type === 'renewal' ? 'Perpanjangan' : 'Pesanan Baru'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {(inv.order?.items || []).map((i) => `${i.item_name} (${i.domain_name})`).join(', ')}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-mono font-bold text-slate-900">{formatRupiah(inv.total_amount)}</p>
                        <p className="text-[10px] text-slate-400">Kode unik: {inv.unique_code}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={inv.status} customLabel={inv.status_label} />
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">{formatDateTime(inv.created_at)}</td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/client/invoices/${inv.id}`}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                              needsPayment
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {needsPayment ? <QrCode className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {needsPayment ? 'Bayar QRIS' : 'Detail'}
                          </Link>
                          {inv.status === 'paid' && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadAuthorizedPdf(
                                  `/client/invoices/${inv.id}/pdf`,
                                  `Invoice-${inv.invoice_number}.pdf`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <Download className="h-3.5 w-3.5" />
                              PDF Lunas
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
