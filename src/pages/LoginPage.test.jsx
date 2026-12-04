import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext } from '../context/authContext'
import LoginPage from './LoginPage'

const mockNavigate = vi.fn()

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

describe('LoginPage', () => {
  it('renders forgot password link, toggles password visibility, and submits credentials', async () => {
    const loginMock = vi.fn().mockResolvedValue({ id: 2, role: 'client', name: 'Budi' })

    render(
      <AuthContext.Provider value={{ user: null, login: loginMock, publicSettings: { brand_name: 'AwanBase' } }}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    const forgotLink = screen.getByRole('link', { name: /Lupa kata sandi\?/i })
    expect(forgotLink).toHaveAttribute('href', '/forgot-password')

    const passwordInput = document.querySelector('input[type="password"]')
    expect(passwordInput).toBeInTheDocument()

    const toggleButton = screen.getByRole('button', { name: /Toggle password visibility/i })
    fireEvent.click(toggleButton)
    expect(passwordInput).toHaveAttribute('type', 'text')

    const emailInput = screen.getByPlaceholderText('nama@usaha.id')
    fireEvent.change(emailInput, { target: { value: 'budi@awanbase.id' } })
    fireEvent.change(passwordInput, { target: { value: 'Secret123!' } })

    fireEvent.click(screen.getByRole('button', { name: /^Masuk$/i }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('budi@awanbase.id', 'Secret123!')
      expect(mockNavigate).toHaveBeenCalledWith('/client')
    })
  })
})
