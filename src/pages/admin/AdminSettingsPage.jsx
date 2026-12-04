import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Mail, QrCode, Save, Send, ShieldAlert } from 'lucide-react'
import api from '../../lib/api'
import BrandLogoField from '../../components/BrandLogoField'
import { getErrorMessage } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'

export default function AdminSettingsPage() {
  const { user, refreshPublicSettings } = useAuth()
  const [settings, setSettings] = useState({})
  const [qrisInfo, setQrisInfo] = useState(null)
  const [qrisCheckError, setQrisCheckError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [error, setError] = useState('')

  const [testEmailTo, setTestEmailTo] = useState(user?.email || '')
  const [sendingTestEmail, setSendingTestEmail] = useState(false)
  const [testEmailStatus, setTestEmailStatus] = useState({ type: '', text: '' })

  useEffect(() => {
    api
      .get('/admin/settings')
      .then((res) => {
        setSettings(res.data.settings || {})
        setQrisInfo(res.data.qris_info || null)
      })
      .finally(() => setLoading(false))
  }, [])

  const handleValidateQris = async () => {
    setQrisCheckError('')
    try {
      const res = await api.post('/admin/settings/validate-qris', {
        payload: settings.qris_static_payload || '',
      })
      setQrisInfo(res.data.info)
    } catch (err) {
      setQrisInfo(null)
      setQrisCheckError(getErrorMessage(err, 'Format QRIS tidak valid.'))
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setSaveMessage('')
    setError('')
    try {
      const res = await api.put('/admin/settings', settings)
      setSettings(res.data.settings || settings)
      setQrisInfo(res.data.qris_info || null)
      await refreshPublicSettings()
      setSaveMessage('Pengaturan sistem berhasil disimpan.')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan pengaturan.'))
    } finally {
      setSaving(false)
    }
  }

  const handleSendTestEmail = async () => {
    setSendingTestEmail(true)
    setTestEmailStatus({ type: '', text: '' })
    try {
      const res = await api.post('/admin/settings/test-email', {
        to: testEmailTo.trim() || undefined,
      })
      setTestEmailStatus({ type: 'success', text: res.data.message })
    } catch (err) {
      setTestEmailStatus({ type: 'error', text: getErrorMessage(err, 'Gagal mengirim email uji coba.') })
    } finally {
      setSendingTestEmail(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Pengaturan Sistem</h1>
          <p className="mt-1 text-sm text-slate-500">
            Atur raw string QRIS Statis merchant, identitas kop Invoice PDF, WhatsApp Support, dan SMTP Email.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}
        </button>
      </div>

      {saveMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {saveMessage}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {/* QRIS Statis Configuration */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Raw String QRIS Statis (EMVCo)</h2>
          </div>
          <button
            type="button"
            onClick={handleValidateQris}
            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
          >
            Validasi Format & CRC16
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Tempel string mentah hasil decode gambar QRIS Statis merchant Anda. Sistem akan otomatis mengubahnya menjadi
          QRIS Dinamis bernominal pas + kode unik 3 digit saat invoice terbit.
        </p>

        <textarea
          rows={3}
          required
          value={settings.qris_static_payload || ''}
          onChange={(e) => setSettings({ ...settings, qris_static_payload: e.target.value })}
          className="mt-3 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs focus:border-blue-500 focus:outline-none"
        />

        {qrisInfo?.valid && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>
              <strong>CRC16 Valid</strong> • Merchant: <strong>{qrisInfo.merchant_name || '-'}</strong> • Kota:{' '}
              <strong>{qrisInfo.merchant_city || '-'}</strong> • Tipe:{' '}
              <strong>{qrisInfo.is_static ? 'Statis (010211)' : 'Dinamis'}</strong>
            </span>
          </div>
        )}
        {qrisCheckError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            <ShieldAlert className="h-4 w-4" /> {qrisCheckError}
          </div>
        )}
      </div>

      {/* Brand & Invoice Kop */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Profil Brand & Kop Invoice PDF</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Brand *</label>
            <input
              type="text"
              required
              value={settings.brand_name || ''}
              onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nomor WhatsApp Support *</label>
            <input
              type="text"
              required
              value={settings.support_whatsapp || ''}
              onChange={(e) => setSettings({ ...settings, support_whatsapp: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email Billing / Invoice</label>
            <input
              type="email"
              value={settings.invoice_email || ''}
              onChange={(e) => setSettings({ ...settings, invoice_email: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Batas Waktu Bayar (Jam)</label>
            <input
              type="number"
              min={1}
              max={168}
              value={settings.invoice_due_hours || 24}
              onChange={(e) => setSettings({ ...settings, invoice_due_hours: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tagline Brand</label>
            <input
              type="text"
              value={settings.brand_tagline || ''}
              onChange={(e) => setSettings({ ...settings, brand_tagline: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <BrandLogoField
            logoUrl={settings.brand_logo_url || ''}
            brandName={settings.brand_name || ''}
            onChange={(val) => setSettings({ ...settings, brand_logo_url: val })}
          />
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat Kop Invoice PDF</label>
            <textarea
              rows={2}
              value={settings.invoice_address || ''}
              onChange={(e) => setSettings({ ...settings, invoice_address: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* SMTP Configuration */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">Konfigurasi SMTP Email (Notifikasi & Pengingat)</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Kosongkan Host SMTP jika ingin menggunakan konfigurasi default `.env` server. Simpan pengaturan terlebih dahulu
          sebelum menekan tombol uji coba email.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">SMTP Host</label>
            <input
              type="text"
              placeholder="smtp.mailgun.org"
              value={settings.smtp_host || ''}
              onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">SMTP Port</label>
            <input
              type="number"
              value={settings.smtp_port || 587}
              onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Enkripsi</label>
            <select
              value={settings.smtp_encryption || 'tls'}
              onChange={(e) => setSettings({ ...settings, smtp_encryption: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="tls">TLS</option>
              <option value="ssl">SSL</option>
              <option value="none">None</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">SMTP Username</label>
            <input
              type="text"
              value={settings.smtp_username || ''}
              onChange={(e) => setSettings({ ...settings, smtp_username: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">SMTP Password</label>
            <input
              type="password"
              value={settings.smtp_password || ''}
              onChange={(e) => setSettings({ ...settings, smtp_password: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">From Email</label>
            <input
              type="email"
              value={settings.smtp_from_address || ''}
              onChange={(e) => setSettings({ ...settings, smtp_from_address: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Test Email box */}
        <div className="mt-5 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              value={testEmailTo}
              onChange={(e) => setTestEmailTo(e.target.value)}
              placeholder="Email tujuan uji coba..."
              className="min-w-56 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
            />
            <button
              type="button"
              disabled={sendingTestEmail}
              onClick={handleSendTestEmail}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {sendingTestEmail ? 'Mengirim...' : 'Kirim Email Uji Coba'}
            </button>
          </div>
          {testEmailStatus.text && (
            <p
              className={`mt-2 text-xs font-semibold ${
                testEmailStatus.type === 'error' ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {testEmailStatus.text}
            </p>
          )}
        </div>
      </div>
    </form>
  )
}
