import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(null)

const STORAGE_KEY = 'awanbase_cart'

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : { domain: null, hosting: null }
    } catch {
      return { domain: null, hosting: null }
    }
  })

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // ignore storage quota errors
    }
  }, [cart])

  const setDomainItem = (domain) => {
    setCart((prev) => ({ ...prev, domain }))
  }

  const setHostingItem = (hosting) => {
    setCart((prev) => ({ ...prev, hosting }))
  }

  const clearCart = () => {
    setCart({ domain: null, hosting: null })
  }

  const itemCount = (cart.domain ? 1 : 0) + (cart.hosting ? 1 : 0)

  const calculateHostingSubtotal = (plan, years) => {
    if (!plan) return 0
    const gross = Number(plan.price_yearly) * Number(years)
    const discount =
      years === 2 ? Number(plan.discount_2y_percent || 0) : years === 3 ? Number(plan.discount_3y_percent || 0) : 0
    return discount > 0 ? Math.round((gross * (100 - discount)) / 100) : gross
  }

  const domainSubtotal = cart.domain
    ? Number(cart.domain.register_price) * Number(cart.domain.duration_years || 1)
    : 0

  const hostingSubtotal = cart.hosting
    ? calculateHostingSubtotal(cart.hosting.plan, Number(cart.hosting.duration_years || 1))
    : 0

  const estimatedTotal = domainSubtotal + hostingSubtotal

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        domainSubtotal,
        hostingSubtotal,
        estimatedTotal,
        setDomainItem,
        setHostingItem,
        clearCart,
        calculateHostingSubtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
