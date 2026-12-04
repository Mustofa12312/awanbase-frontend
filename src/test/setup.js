import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => ({
    fillRect: () => {},
    clearRect: () => {},
    drawImage: () => {},
    strokeRect: () => {},
    fillText: () => {},
    scale: () => {},
  })
}

afterEach(() => {
  cleanup()
})
