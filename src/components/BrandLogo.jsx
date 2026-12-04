import { useState } from 'react'
import { Cloud } from 'lucide-react'

export default function BrandLogo({
  logoUrl,
  brandName = 'AwanBase',
  sizeClass = 'h-9 w-9',
  iconClass = 'h-5 w-5',
  imgClassName = '',
  fallbackClassName = '',
}) {
  const [failedUrl, setFailedUrl] = useState('')
  const normalizedUrl = typeof logoUrl === 'string' ? logoUrl.trim() : ''
  const showImage = Boolean(normalizedUrl && failedUrl !== normalizedUrl)

  if (showImage) {
    return (
      <img
        src={normalizedUrl}
        alt={brandName}
        onError={() => setFailedUrl(normalizedUrl)}
        className={`${sizeClass} rounded-xl bg-white object-contain p-0.5 shadow-xs ring-1 ring-slate-200/80 ${imgClassName}`}
      />
    )
  }

  return (
    <div
      className={`flex ${sizeClass} items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm ${fallbackClassName}`}
    >
      <Cloud className={iconClass} />
    </div>
  )
}
