import MenuCard from '../components/MenuCard'
import Cart from '../components/Cart'
import { MENUS } from '../data/menus'

function OrderPage({ cartItems, onAddToCart, onUpdateCartQuantity, onPlaceOrder }) {
  const handleOrder = () => {
    if (cartItems.length === 0) return
    onPlaceOrder()
    alert('주문이 완료되었습니다.')
  }

  return (
    <main className="order-page">
      <section className="menu-grid">
        {MENUS.map((menu) => (
          <MenuCard key={menu.id} menu={menu} onAdd={onAddToCart} />
        ))}
      </section>
      <Cart
        items={cartItems}
        onUpdateQuantity={onUpdateCartQuantity}
        onOrder={handleOrder}
      />
    </main>
  )
}

export default OrderPage
