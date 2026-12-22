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

function formatOrderDate(date) {
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${month}월 ${day}일 ${hours}:${minutes}`
}

function App() {
  const [currentPage, setCurrentPage] = useState('order')
  const [stocks, setStocks] = useState(INITIAL_STOCKS)
  const [orders, setOrders] = useState(INITIAL_ORDERS)

  const handlePlaceOrder = (cartItems) => {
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
        <OrderPage onPlaceOrder={handlePlaceOrder} />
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
