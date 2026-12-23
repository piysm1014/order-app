import { useCallback, useEffect, useState } from 'react'
import Header from './components/Header'
import OrderPage from './pages/OrderPage'
import AdminPage from './pages/AdminPage'
import {
  advanceOrderStatus,
  createOrder,
  fetchMenus,
  fetchOrders,
  updateMenuStock,
} from './api/client'
import './App.css'

function createCartKey(menuId, options) {
  const optionIds = options.map((option) => option.id).sort((a, b) => a - b)
  return [menuId, ...optionIds].join('-')
}

function getCartQuantity(cartItems, menuId) {
  return cartItems
    .filter((item) => item.menu.id === menuId)
    .reduce((sum, item) => sum + item.quantity, 0)
}

function App() {
  const [currentPage, setCurrentPage] = useState('order')
  const [cartItems, setCartItems] = useState([])
  const [menus, setMenus] = useState([])
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadMenus = useCallback(async () => {
    setMenus(await fetchMenus())
  }, [])

  const loadOrders = useCallback(async () => {
    setOrders(await fetchOrders())
  }, [])

  useEffect(() => {
    let ignore = false
    Promise.all([fetchMenus(), fetchOrders()])
      .then(([menuData, orderData]) => {
        if (ignore) return
        setMenus(menuData)
        setOrders(orderData)
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message)
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  const handleNavigate = (page) => {
    setCurrentPage(page)
    Promise.all([loadMenus(), loadOrders()]).catch((err) => setLoadError(err.message))
  }

  const handleAddToCart = (menu, options) => {
    if (getCartQuantity(cartItems, menu.id) + 1 > menu.stock) {
      alert(`${menu.name}의 재고가 부족합니다. (남은 재고 ${menu.stock}개)`)
      return
    }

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
    const target = cartItems.find((item) => item.key === key)
    if (!target) return

    const stock = menus.find((menu) => menu.id === target.menu.id)?.stock ?? target.menu.stock
    if (delta > 0 && getCartQuantity(cartItems, target.menu.id) + delta > stock) {
      alert(`${target.menu.name}의 재고가 부족합니다. (남은 재고 ${stock}개)`)
      return
    }

    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    )
  }

  const handlePlaceOrder = async () => {
    const items = cartItems.map((item) => ({
      menuId: item.menu.id,
      quantity: item.quantity,
      optionIds: item.options.map((option) => option.id),
    }))

    try {
      await createOrder(items)
      setCartItems([])
      alert('주문이 완료되었습니다.')
    } catch (err) {
      alert(err.message)
    } finally {
      await Promise.all([loadMenus(), loadOrders()]).catch((err) => setLoadError(err.message))
    }
  }

  const handleUpdateStock = async (menuId, delta) => {
    try {
      const updated = await updateMenuStock(menuId, delta)
      setMenus((prev) =>
        prev.map((menu) => (menu.id === updated.id ? { ...menu, stock: updated.stock } : menu)),
      )
    } catch (err) {
      alert(err.message)
    }
  }

  const handleAdvanceOrderStatus = async (orderId) => {
    try {
      const updated = await advanceOrderStatus(orderId)
      setOrders((prev) => prev.map((order) => (order.id === updated.id ? updated : order)))
    } catch (err) {
      alert(err.message)
    }
  }

  const renderPage = () => {
    if (isLoading) {
      return <p className="status-message">메뉴를 불러오는 중입니다...</p>
    }
    if (loadError) {
      return (
        <p className="status-message status-message--error">
          데이터를 불러오지 못했습니다. 서버가 실행 중인지 확인해 주세요. ({loadError})
        </p>
      )
    }
    if (currentPage === 'order') {
      return (
        <OrderPage
          menus={menus}
          cartItems={cartItems}
          onAddToCart={handleAddToCart}
          onUpdateCartQuantity={handleUpdateCartQuantity}
          onPlaceOrder={handlePlaceOrder}
        />
      )
    }
    return (
      <AdminPage
        menus={menus}
        orders={orders}
        onUpdateStock={handleUpdateStock}
        onAdvanceOrderStatus={handleAdvanceOrderStatus}
      />
    )
  }

  return (
    <div className="app">
      <Header currentPage={currentPage} onNavigate={handleNavigate} />
      {renderPage()}
    </div>
  )
}

export default App
