import { useEffect, useState } from 'react'
import './App.css'

const apiBase = import.meta.env.VITE_API_BASE ?? ''

function apiUrl(path) {
  return `${apiBase}${path}`
}

const ORDER_STATUS = {
  received: '주문 접수',
  making: '제조 중',
  done: '제조 완료',
}

function formatPrice(value) {
  return `${value.toLocaleString('ko-KR')}원`
}

function formatDateTime(date) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${hours}:${minutes}`
}

function optionKey(optionIds) {
  return [...optionIds].sort().join(',')
}

function itemName(item) {
  const optionText = item.options.map((option) => option.name).join(', ')
  return optionText ? `${item.name} (${optionText})` : item.name
}

function itemLabel(item) {
  return `${itemName(item)} x ${item.quantity}`
}

function reservedCount(cart, menuId) {
  return cart
    .filter((item) => item.menuId === menuId)
    .reduce((sum, item) => sum + item.quantity, 0)
}

function stockState(count) {
  if (count === 0) return '품절'
  if (count < 5) return '주의'
  return '정상'
}

function statusActionLabel(status) {
  if (status === ORDER_STATUS.received) return '제조 시작'
  if (status === ORDER_STATUS.making) return '제조 완료'
  return '제조 완료'
}

function toViewOrder(order) {
  return {
    id: order.id,
    orderedAt: new Date(order.orderedAt),
    status: order.status,
    total: order.totalPrice,
    items: order.items.map((item) => ({
      id: item.id,
      name: item.menuName,
      options: item.options,
      quantity: item.quantity,
    })),
  }
}

async function readJson(response) {
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(body.message || '요청에 실패했습니다.')
  }
  return body
}

function Header({ screen, onChangeScreen }) {
  return (
    <header className="header">
      <p className="brand">COZY</p>
      <nav className="nav" aria-label="화면 이동">
        <button
          type="button"
          className="nav-button"
          aria-current={screen === 'order' ? 'page' : undefined}
          onClick={() => onChangeScreen('order')}
        >
          주문하기
        </button>
        <button
          type="button"
          className="nav-button"
          aria-current={screen === 'admin' ? 'page' : undefined}
          onClick={() => onChangeScreen('admin')}
        >
          관리자
        </button>
      </nav>
    </header>
  )
}

function OrderPage({
  menus,
  menusReady,
  selectedOptions,
  onToggleOption,
  onAddToCart,
  onChangeQuantity,
  cart,
  total,
  notice,
  submitting,
  onPlaceOrder,
}) {
  return (
    <main>
      <section className="menu-list" aria-label="메뉴">
        {!menusReady ? <p className="order-notice">메뉴를 불러오는 중입니다.</p> : null}
        {menus.map((menu) => {
          const selected = selectedOptions[menu.id] ?? []
          const state = stockState(menu.stock)
          const soldOut = menu.stock === 0
          const canAdd = menu.stock - reservedCount(cart, menu.id) > 0
          return (
            <article key={menu.id} className="menu-card">
              <img className="menu-image" src={menu.image} alt={menu.name} />
              <h2 className="menu-name">{menu.name}</h2>
              <p className="menu-price">{formatPrice(menu.price)}</p>
              <p className="menu-description">{menu.description}</p>
              <p className="stock-state" data-state={state}>
                {state}
              </p>
              <div className="menu-options">
                {menu.options.map((option) => (
                  <label key={option.id}>
                    <input
                      type="checkbox"
                      checked={selected.includes(option.id)}
                      onChange={() => onToggleOption(menu.id, option.id)}
                    />
                    {`${option.name} (+${option.price.toLocaleString('ko-KR')}원)`}
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="action-button"
                disabled={!canAdd}
                onClick={() => onAddToCart(menu)}
              >
                {soldOut ? '품절' : '담기'}
              </button>
            </article>
          )
        })}
      </section>

      <section className="cart" aria-label="장바구니">
        <h2>장바구니</h2>
        {notice ? (
          <p className="order-notice" data-type={notice.type} role="status">
            {notice.message}
          </p>
        ) : null}
        <div className="cart-body">
          <div className="cart-orders">
            <ul className="cart-items">
              {cart.map((item) => {
                const name = itemName(item)
                const menu = menus.find((entry) => entry.id === item.menuId)
                const canIncrease =
                  (menu?.stock ?? 0) - reservedCount(cart, item.menuId) > 0
                return (
                  <li key={item.key}>
                    <span className="cart-item-name">{name}</span>
                    <div className="cart-qty">
                      <button
                        type="button"
                        aria-label={`${name} 수량 줄이기`}
                        onClick={() => onChangeQuantity(item.key, -1)}
                      >
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`${name} 수량 늘리기`}
                        disabled={!canIncrease}
                        onClick={() => onChangeQuantity(item.key, 1)}
                      >
                        +
                      </button>
                    </div>
                    <span className="cart-item-price">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="cart-summary">
            <p className="cart-total">
              <span>총 금액</span>
              <strong>{formatPrice(total)}</strong>
            </p>
            <button
              type="button"
              className="action-button"
              disabled={cart.length === 0 || submitting}
              onClick={onPlaceOrder}
            >
              주문하기
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}

function AdminPage({ menus, orders, notice, onChangeStock, onAdvanceOrder }) {
  const dashboard = [
    { label: '총 주문', value: orders.length },
    {
      label: '주문 접수',
      value: orders.filter((order) => order.status === ORDER_STATUS.received)
        .length,
    },
    {
      label: '제조 중',
      value: orders.filter((order) => order.status === ORDER_STATUS.making)
        .length,
    },
    {
      label: '제조 완료',
      value: orders.filter((order) => order.status === ORDER_STATUS.done)
        .length,
    },
  ]

  return (
    <main className="admin">
      {notice ? (
        <p className="order-notice" data-type={notice.type} role="status">
          {notice.message}
        </p>
      ) : null}
      <section className="panel" aria-label="관리자 대시보드">
        <h2>관리자 대시보드</h2>
        <div className="dashboard-list">
          {dashboard.map((item) => (
            <article key={item.label} className="dashboard-item">
              <p className="dashboard-label">{item.label}</p>
              <p className="dashboard-value">{item.value}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel" aria-label="재고 현황">
        <h2>재고 현황</h2>
        <div className="stock-list">
          {menus.map((menu) => {
            const state = stockState(menu.stock)
            return (
              <article key={menu.id} className="stock-card">
                <h3 className="stock-name">{menu.name}</h3>
                <div className="stock-info">
                  <p className="stock-count">{menu.stock}개</p>
                  <p className="stock-state" data-state={state}>
                    {state}
                  </p>
                </div>
                <div className="stock-controls">
                  <button
                    type="button"
                    className="stock-button"
                    aria-label={`${menu.name} 재고 늘리기`}
                    onClick={() => onChangeStock(menu.id, 1)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="stock-button"
                    aria-label={`${menu.name} 재고 줄이기`}
                    disabled={menu.stock === 0}
                    onClick={() => onChangeStock(menu.id, -1)}
                  >
                    -
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="panel" aria-label="주문 현황">
        <h2>주문 현황</h2>
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id} className="order-row">
              <span className="order-time">{formatDateTime(order.orderedAt)}</span>
              <div className="order-menu">
                {order.items.map((item) => (
                  <p key={item.id}>{itemLabel(item)}</p>
                ))}
              </div>
              <span className="order-price">{formatPrice(order.total)}</span>
              <span className="order-status">{order.status}</span>
              <button
                type="button"
                className="action-button"
                disabled={order.status === ORDER_STATUS.done}
                onClick={() => onAdvanceOrder(order.id)}
              >
                {statusActionLabel(order.status)}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

function App() {
  const [screen, setScreen] = useState('order')
  const [menus, setMenus] = useState([])
  const [menusReady, setMenusReady] = useState(false)
  const [selectedOptions, setSelectedOptions] = useState({})
  const [cart, setCart] = useState([])
  const [orders, setOrders] = useState([])
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let ignore = false

    async function loadMenus() {
      try {
        const body = await readJson(await fetch(apiUrl('/api/menus')))
        if (ignore) return
        setMenus(body)
        setSelectedOptions((current) => {
          const next = {}
          for (const menu of body) {
            next[menu.id] = current[menu.id] ?? []
          }
          return next
        })
      } catch (error) {
        if (!ignore) {
          setNotice({
            type: 'error',
            message: error.message || '메뉴를 불러오지 못했습니다.',
          })
        }
      } finally {
        if (!ignore) setMenusReady(true)
      }
    }

    loadMenus()
    return () => {
      ignore = true
    }
  }, [screen])

  useEffect(() => {
    if (screen !== 'admin') return
    let ignore = false

    async function loadOrders() {
      try {
        const body = await readJson(await fetch(apiUrl('/api/orders')))
        if (!ignore) setOrders(body.map(toViewOrder))
      } catch (error) {
        if (!ignore) {
          setNotice({
            type: 'error',
            message: error.message || '주문을 불러오지 못했습니다.',
          })
        }
      }
    }

    loadOrders()
    return () => {
      ignore = true
    }
  }, [screen])

  function changeScreen(next) {
    setNotice(null)
    setScreen(next)
  }

  function toggleOption(menuId, optionId) {
    setSelectedOptions((current) => {
      const selected = current[menuId] ?? []
      const next = selected.includes(optionId)
        ? selected.filter((id) => id !== optionId)
        : [...selected, optionId]
      return { ...current, [menuId]: next }
    })
  }

  function addToCart(menu) {
    const optionIds = selectedOptions[menu.id] ?? []
    const options = menu.options.filter((option) => optionIds.includes(option.id))
    const key = `${menu.id}:${optionKey(optionIds)}`
    const unitPrice =
      menu.price + options.reduce((sum, option) => sum + option.price, 0)

    setNotice(null)
    setCart((current) => {
      if (menu.stock - reservedCount(current, menu.id) < 1) return current
      const existing = current.find((item) => item.key === key)
      if (existing) {
        return current.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item,
        )
      }
      return [
        ...current,
        {
          key,
          menuId: menu.id,
          name: menu.name,
          options,
          quantity: 1,
          unitPrice,
        },
      ]
    })
  }

  function changeQuantity(key, delta) {
    setNotice(null)
    setCart((current) =>
      current.flatMap((item) => {
        if (item.key !== key) return [item]
        const nextQuantity = item.quantity + delta
        if (nextQuantity <= 0) return []
        const menu = menus.find((entry) => entry.id === item.menuId)
        if (
          delta > 0 &&
          (menu?.stock ?? 0) - reservedCount(current, item.menuId) < 1
        ) {
          return [item]
        }
        return [{ ...item, quantity: nextQuantity }]
      }),
    )
  }

  async function placeOrder() {
    if (cart.length === 0 || submitting) return
    setSubmitting(true)
    setNotice(null)
    try {
      const body = await readJson(
        await fetch(apiUrl('/api/orders'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((item) => ({
              menuId: item.menuId,
              optionIds: item.options.map((option) => option.id),
              quantity: item.quantity,
            })),
          }),
        }),
      )
      setCart([])
      setOrders((current) => [...current, toViewOrder(body)])
      setNotice({ type: 'success', message: '주문이 접수되었습니다.' })
      const latestMenus = await readJson(await fetch(apiUrl('/api/menus')))
      setMenus(latestMenus)
    } catch (error) {
      setNotice({
        type: 'error',
        message: error.message || '주문에 실패했습니다.',
      })
      try {
        setMenus(await readJson(await fetch(apiUrl('/api/menus'))))
      } catch {
        // 재고 갱신에 실패해도 주문 오류 메시지를 유지한다.
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function changeStock(menuId, delta) {
    try {
      const body = await readJson(
        await fetch(apiUrl(`/api/menus/${menuId}/stock`), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ delta }),
        }),
      )
      setMenus((current) =>
        current.map((menu) =>
          menu.id === body.id ? { ...menu, stock: body.stock } : menu,
        ),
      )
    } catch (error) {
      setNotice({
        type: 'error',
        message: error.message || '재고를 바꾸지 못했습니다.',
      })
    }
  }

  async function advanceOrder(orderId) {
    try {
      const body = await readJson(
        await fetch(apiUrl(`/api/orders/${orderId}/status`), { method: 'PATCH' }),
      )
      const next = toViewOrder(body)
      setOrders((current) =>
        current.map((order) => (order.id === orderId ? next : order)),
      )
    } catch (error) {
      setNotice({
        type: 'error',
        message: error.message || '주문 상태를 바꾸지 못했습니다.',
      })
    }
  }

  const total = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  )

  return (
    <div className="app">
      <Header screen={screen} onChangeScreen={changeScreen} />
      {screen === 'order' ? (
        <OrderPage
          menus={menus}
          menusReady={menusReady}
          selectedOptions={selectedOptions}
          onToggleOption={toggleOption}
          onAddToCart={addToCart}
          onChangeQuantity={changeQuantity}
          cart={cart}
          total={total}
          notice={notice}
          submitting={submitting}
          onPlaceOrder={placeOrder}
        />
      ) : (
        <AdminPage
          menus={menus}
          orders={orders}
          notice={notice}
          onChangeStock={changeStock}
          onAdvanceOrder={advanceOrder}
        />
      )}
    </div>
  )
}

export default App
