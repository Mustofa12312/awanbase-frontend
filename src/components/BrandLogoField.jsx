import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import api from '../lib/api'
import { useAuth } from '../context/AuthContext'
import BrandLogo from './BrandLogo'

export default function BrandLogoField({ logoUrl, brandName, onChange }) {
  const { refreshPublicSettings } = useAuth()
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [status, setStatus] = useState({ type: '', text: '' })

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploading(true)
    setStatus({ type: '', text: '' })

    try {
      const formData = new FormData()
      formData.append('logo', file)
      const res = await api.post('/admin/settings/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      const nextUrl = res.data?.brand_logo_url || ''
      onChange(nextUrl)
      await refreshPublicSettings()
      setStatus({ type: 'success', text: res.data?.message || 'Logo brand berhasil diunggah.' })
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.message || 'Gagal mengunggah logo (maks 2 MB: PNG, JPG, WEBP).',
      })
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <div className="sm:col-span-2">
      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
        Logo Brand (Header & Invoice PDF)
      </label>
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center">
        <BrandLogo logoUrl={logoUrl} brandName={brandName || 'AwanBase'} sizeClass="h-12 w-12 shrink-0" />

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
              {uploading ? 'Mengunggah...' : 'Unggah File Logo'}
            </button>

            {logoUrl && (
              <button
                type="button"
                onClick={() => {
                  onChange('')
                  setStatus({ type: '', text: '' })
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Logo
              </button>
            )}
          </div>

          <input
            type="text"
            placeholder="/storage/brand/logo.png atau URL gambar..."
            value={logoUrl || ''}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          />

          <p className="text-[11px] text-slate-500">
            Format PNG/JPG/WEBP maksimal 2 MB. Logo lokal hasil unggah otomatis dirender pada header aplikasi dan PDF invoice.
          </p>

          {status.text && (
            <p className={`text-xs font-semibold ${status.type === 'error' ? 'text-rose-600' : 'text-emerald-700'}`}>
              {status.text}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
