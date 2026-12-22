import { useState } from 'react'
import Header from './components/Header'
import OrderPage from './pages/OrderPage'
import AdminPage from './pages/AdminPage'
import { MENUS } from './data/menus'
import './App.css'

const INITIAL_STOCKS = MENUS.slice(0, 3).map((menu) => ({
  id: menu.id,
  name: menu.name,
  count: 10,
}))

const INITIAL_ORDERS = [
  {
    id: 1,
    orderedAt: '7월 31일 13:00',
    items: [{ name: '아메리카노(ICE)', options: [], quantity: 1 }],
    totalPrice: 4000,
    status: '주문 접수',
  },
]

function createCartKey(menuId, options) {
  const optionIds = options.map((option) => option.id).sort()
  return [menuId, ...optionIds].join('-')
}

function formatOrderDate(date) {
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${month}월 ${day}일 ${hours}:${minutes}`
}

function App() {
  const [currentPage, setCurrentPage] = useState('order')
  const [cartItems, setCartItems] = useState([])
  const [stocks, setStocks] = useState(INITIAL_STOCKS)
  const [orders, setOrders] = useState(INITIAL_ORDERS)

  const handleAddToCart = (menu, options) => {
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

  const handleUpdateCartQuantity = (key, delta) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    )
  }

  const handlePlaceOrder = () => {
    const totalPrice = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const newOrder = {
      id: Date.now(),
      orderedAt: formatOrderDate(new Date()),
      items: cartItems.map((item) => ({
        name: item.menu.name,
        options: item.options,
        quantity: item.quantity,
      })),
      totalPrice,
      status: '주문 접수',
    }
    setOrders((prev) => [newOrder, ...prev])
    setCartItems([])
  }

  const handleUpdateStock = (menuId, delta) => {
    setStocks((prev) =>
      prev.map((stock) =>
        stock.id === menuId ? { ...stock, count: Math.max(0, stock.count + delta) } : stock,
      ),
    )
  }

  const handleAdvanceOrderStatus = (orderId) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order
        if (order.status === '주문 접수') return { ...order, status: '제조 중' }
        if (order.status === '제조 중') return { ...order, status: '제조 완료' }
        return order
      }),
    )
  }

  return (
    <div className="app">
      <Header currentPage={currentPage} onNavigate={setCurrentPage} />
      {currentPage === 'order' ? (
        <OrderPage
          cartItems={cartItems}
          onAddToCart={handleAddToCart}
          onUpdateCartQuantity={handleUpdateCartQuantity}
          onPlaceOrder={handlePlaceOrder}
        />
      ) : (
        <AdminPage
          stocks={stocks}
          orders={orders}
          onUpdateStock={handleUpdateStock}
          onAdvanceOrderStatus={handleAdvanceOrderStatus}
        />
      )}
    </div>
  )
}

export default App
