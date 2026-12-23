import { useState } from 'react'
import MenuCard from '../components/MenuCard'
import Cart from '../components/Cart'

function OrderPage({ menus, cartItems, onAddToCart, onUpdateCartQuantity, onPlaceOrder }) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleOrder = async () => {
    if (cartItems.length === 0 || isSubmitting) return
    setIsSubmitting(true)
    try {
      await onPlaceOrder()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="order-page">
      <section className="menu-grid">
        {menus.map((menu) => (
          <MenuCard key={menu.id} menu={menu} onAdd={onAddToCart} />
        ))}
      </section>
      <Cart
        items={cartItems}
        onUpdateQuantity={onUpdateCartQuantity}
        onOrder={handleOrder}
        isSubmitting={isSubmitting}
      />
    </main>
  )
}

export default OrderPage
