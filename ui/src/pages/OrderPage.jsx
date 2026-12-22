import { useState } from 'react'
import MenuCard from '../components/MenuCard'
import Cart from '../components/Cart'
import { MENUS } from '../data/menus'

function createCartKey(menuId, options) {
  const optionIds = options.map((option) => option.id).sort()
  return [menuId, ...optionIds].join('-')
}

function OrderPage({ onPlaceOrder }) {
  const [cartItems, setCartItems] = useState([])

  const handleAdd = (menu, options) => {
    const key = createCartKey(menu.id, options)
    const unitPrice = menu.price + options.reduce((sum, option) => sum + option.price, 0)

    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key)
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item,
        )
      }
      return [...prev, { key, menu, options, unitPrice, quantity: 1 }]
    })
  }

  const handleUpdateQuantity = (key, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    )
  }

  const handleOrder = () => {
    if (cartItems.length === 0) return
    onPlaceOrder(cartItems)
    alert('주문이 완료되었습니다.')
    setCartItems([])
  }

  return (
    <main className="order-page">
      <section className="menu-grid">
        {MENUS.map((menu) => (
          <MenuCard key={menu.id} menu={menu} onAdd={handleAdd} />
        ))}
      </section>
      <Cart
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onOrder={handleOrder}
      />
    </main>
  )
}

export default OrderPage
